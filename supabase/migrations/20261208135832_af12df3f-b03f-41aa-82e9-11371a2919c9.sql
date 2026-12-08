-- ===== Types =====
CREATE TYPE public.app_role AS ENUM ('registered_user','organization','reviewer','editor','admin','super_admin');
CREATE TYPE public.opportunity_status AS ENUM ('draft','pending_review','open','closing_soon','closed','expired','archived');
CREATE TYPE public.review_status AS ENUM ('pending','approved','rejected','changes_requested');
CREATE TYPE public.application_status AS ENUM ('planning','in_progress','submitted','interview','offered','rejected','withdrawn');

-- ===== Shared helpers =====
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ===== People =====
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text CHECK (char_length(full_name) <= 120),
  country text CHECK (char_length(country) <= 80),
  bio text CHECK (char_length(bio) <= 1000),
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('editor','admin','super_admin'))
$$;
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','super_admin'))
$$;
CREATE OR REPLACE FUNCTION public.is_reviewer(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('reviewer','admin','super_admin'))
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role), public.is_staff(uuid), public.is_admin(uuid), public.is_reviewer(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role), public.is_staff(uuid), public.is_admin(uuid), public.is_reviewer(uuid) TO authenticated, service_role;

CREATE POLICY "Own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_admin(auth.uid()));
CREATE POLICY "Own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid() OR public.is_admin(auth.uid())) WITH CHECK (id = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "Own roles read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin(auth.uid()));
CREATE POLICY "Super admins manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(),'super_admin')) WITH CHECK (public.has_role(auth.uid(),'super_admin'));

CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name) VALUES (NEW.id, left(NEW.raw_user_meta_data->>'full_name', 120)) ON CONFLICT DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'registered_user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ===== Opportunities domain =====
CREATE TABLE public.opportunity_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  description text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 200),
  slug text UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  description text CHECK (char_length(description) <= 4000),
  website_url text CHECK (website_url ~ '^https://'),
  country text,
  logo_path text,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.organizations (created_by);

CREATE TABLE public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);
CREATE INDEX ON public.organization_members (user_id);

CREATE OR REPLACE FUNCTION public.is_org_member(_user_id uuid, _org uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.organization_members WHERE user_id = _user_id AND organization_id = _org)
$$;
REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) TO authenticated, service_role;

CREATE TABLE public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  summary text CHECK (char_length(summary) <= 500),
  description text CHECK (char_length(description) <= 20000),
  category_id uuid REFERENCES public.opportunity_categories(id) ON DELETE SET NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  provider_name text CHECK (char_length(provider_name) <= 200),
  country text,
  region text,
  is_remote boolean,
  eligibility text,
  benefits text,
  funding_type text,
  education_level text,
  official_url text CHECK (official_url ~ '^https://'),
  application_url text CHECK (application_url ~ '^https://'),
  opens_at date,
  deadline date,
  status public.opportunity_status NOT NULL DEFAULT 'draft',
  is_verified_source boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  last_checked_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT deadline_after_open CHECK (deadline IS NULL OR opens_at IS NULL OR deadline >= opens_at)
);
CREATE INDEX ON public.opportunities (category_id);
CREATE INDEX ON public.opportunities (organization_id);
CREATE INDEX ON public.opportunities (created_by);
CREATE INDEX ON public.opportunities (status, deadline);

CREATE TABLE public.opportunity_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  url text NOT NULL CHECK (url ~ '^https://'),
  label text CHECK (char_length(label) <= 200),
  is_official boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.opportunity_sources (opportunity_id);

CREATE TABLE public.opportunity_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  reviewer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  checked_at timestamptz NOT NULL DEFAULT now(),
  outcome public.review_status NOT NULL DEFAULT 'approved',
  notes text CHECK (char_length(notes) <= 4000)
);
CREATE INDEX ON public.opportunity_verifications (opportunity_id);
CREATE INDEX ON public.opportunity_verifications (reviewer_id);

CREATE TABLE public.opportunity_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid REFERENCES public.opportunities(id) ON DELETE CASCADE,
  reporter_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 100),
  details text CHECK (char_length(details) <= 4000),
  contact_email text CHECK (char_length(contact_email) <= 254),
  status public.review_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.opportunity_reports (opportunity_id);
CREATE INDEX ON public.opportunity_reports (reporter_id);

GRANT SELECT ON public.opportunity_categories, public.organizations, public.opportunities, public.opportunity_sources TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.opportunity_categories, public.organizations, public.organization_members, public.opportunities, public.opportunity_sources, public.opportunity_verifications, public.opportunity_reports TO authenticated;
GRANT INSERT ON public.opportunity_reports TO anon;
GRANT ALL ON public.opportunity_categories, public.organizations, public.organization_members, public.opportunities, public.opportunity_sources, public.opportunity_verifications, public.opportunity_reports TO service_role;
ALTER TABLE public.opportunity_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads categories" ON public.opportunity_categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Staff manage categories" ON public.opportunity_categories FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE POLICY "Public reads published orgs" ON public.organizations FOR SELECT TO anon USING (is_published);
CREATE POLICY "Users read orgs" ON public.organizations FOR SELECT TO authenticated USING (is_published OR public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()) OR public.is_org_member(auth.uid(), id));
CREATE POLICY "Org accounts create org" ON public.organizations FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()) OR (public.has_role(auth.uid(),'organization') AND created_by = auth.uid() AND is_published = false));
CREATE POLICY "Members or staff update org" ON public.organizations FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()) OR public.is_org_member(auth.uid(), id)) WITH CHECK (public.is_staff(auth.uid()) OR public.is_org_member(auth.uid(), id));
CREATE POLICY "Staff delete org" ON public.organizations FOR DELETE TO authenticated USING (public.is_admin(auth.uid()));

CREATE POLICY "Members read own membership" ON public.organization_members FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "Admins manage membership" ON public.organization_members FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Public reads published opportunities" ON public.opportunities FOR SELECT TO anon USING (status IN ('open','closing_soon','closed','expired'));
CREATE POLICY "Users read opportunities" ON public.opportunities FOR SELECT TO authenticated USING (status IN ('open','closing_soon','closed','expired') OR public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()));
CREATE POLICY "Staff create opportunities" ON public.opportunities FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff or reviewers update opportunities" ON public.opportunities FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid())) WITH CHECK (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()));
CREATE POLICY "Admins delete opportunities" ON public.opportunities FOR DELETE TO authenticated USING (public.is_admin(auth.uid()));

CREATE POLICY "Public reads sources of published" ON public.opportunity_sources FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.status IN ('open','closing_soon','closed','expired')));
CREATE POLICY "Staff manage sources" ON public.opportunity_sources FOR ALL TO authenticated USING (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid())) WITH CHECK (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()));

CREATE POLICY "Staff read verifications" ON public.opportunity_verifications FOR SELECT TO authenticated USING (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()));
CREATE POLICY "Reviewers record verifications" ON public.opportunity_verifications FOR INSERT TO authenticated WITH CHECK (public.is_reviewer(auth.uid()) AND reviewer_id = auth.uid());

CREATE POLICY "Anyone sends a report" ON public.opportunity_reports FOR INSERT TO anon, authenticated WITH CHECK (status = 'pending' AND (reporter_id IS NULL OR reporter_id = auth.uid()));
CREATE POLICY "Reporter or staff read reports" ON public.opportunity_reports FOR SELECT TO authenticated USING (reporter_id = auth.uid() OR public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()));
CREATE POLICY "Staff update reports" ON public.opportunity_reports FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid())) WITH CHECK (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()));

CREATE TRIGGER opportunity_categories_updated BEFORE UPDATE ON public.opportunity_categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER organizations_updated BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER opportunities_updated BEFORE UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Only reviewers may set "verified source", and only with a recorded verification; reviewers (non-editors) may only change review fields.
CREATE OR REPLACE FUNCTION public.guard_opportunity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF NEW.is_verified_source AND (TG_OP = 'INSERT' OR NOT OLD.is_verified_source) THEN
    IF NOT public.is_reviewer(auth.uid()) THEN
      RAISE EXCEPTION 'Only reviewers can mark an opportunity as a verified source';
    END IF;
    IF TG_OP = 'INSERT' OR NOT EXISTS (SELECT 1 FROM public.opportunity_verifications v WHERE v.opportunity_id = NEW.id AND v.outcome = 'approved') THEN
      RAISE EXCEPTION 'A recorded verification is required before marking a verified source';
    END IF;
  END IF;
  IF TG_OP = 'UPDATE' AND NOT public.is_staff(auth.uid()) THEN
    IF (to_jsonb(NEW) - ARRAY['status','is_verified_source','last_checked_at','updated_at']) IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['status','is_verified_source','last_checked_at','updated_at']) THEN
      RAISE EXCEPTION 'Reviewers may only change review fields';
    END IF;
  END IF;
  IF NEW.status IN ('open','closing_soon') AND NEW.published_at IS NULL THEN NEW.published_at = now(); END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER opportunities_guard BEFORE INSERT OR UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.guard_opportunity();

-- ===== Resources and learning =====
CREATE TABLE public.resource_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description text CHECK (char_length(description) <= 4000),
  category_id uuid REFERENCES public.resource_categories(id) ON DELETE SET NULL,
  url text CHECK (url ~ '^https://'),
  provider_name text,
  country text,
  logo_path text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.resources (category_id);
CREATE TABLE public.learning_platforms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 200),
  description text,
  url text CHECK (url ~ '^https://'),
  is_free boolean,
  logo_path text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform_id uuid REFERENCES public.learning_platforms(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description text,
  url text CHECK (url ~ '^https://'),
  level text,
  is_free boolean,
  has_certificate boolean,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.courses (platform_id);
CREATE TABLE public.videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description text,
  url text NOT NULL CHECK (url ~ '^https://'),
  channel_name text,
  duration_minutes int CHECK (duration_minutes > 0),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.roadmap_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id uuid NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.roadmap_stages (roadmap_id);
CREATE TABLE public.roadmap_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stage_id uuid NOT NULL REFERENCES public.roadmap_stages(id) ON DELETE CASCADE,
  resource_id uuid REFERENCES public.resources(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  video_id uuid REFERENCES public.videos(id) ON DELETE CASCADE,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT one_target CHECK (num_nonnulls(resource_id, course_id, video_id) = 1)
);
CREATE INDEX ON public.roadmap_resources (stage_id);
CREATE INDEX ON public.roadmap_resources (resource_id);
CREATE INDEX ON public.roadmap_resources (course_id);
CREATE INDEX ON public.roadmap_resources (video_id);

-- ===== Career =====
CREATE TABLE public.career_guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  summary text,
  body text CHECK (char_length(body) <= 50000),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.career_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  description text,
  template_type text,
  file_path text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.career_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  summary text,
  body text CHECK (char_length(body) <= 50000),
  cover_image_path text,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.career_articles (author_id);

-- Shared grants/policies for published content tables
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['resources','learning_platforms','courses','videos','roadmaps','career_guides','career_templates','career_articles'] LOOP
    EXECUTE format('GRANT SELECT ON public.%I TO anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Public reads published" ON public.%I FOR SELECT TO anon USING (is_published)', t);
    EXECUTE format('CREATE POLICY "Users read published or staff" ON public.%I FOR SELECT TO authenticated USING (is_published OR public.is_staff(auth.uid()))', t);
    EXECUTE format('CREATE POLICY "Staff manage" ON public.%I FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()))', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t || '_updated', t);
  END LOOP;
END $$;

GRANT SELECT ON public.resource_categories, public.roadmap_stages, public.roadmap_resources TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.resource_categories, public.roadmap_stages, public.roadmap_resources TO authenticated;
GRANT ALL ON public.resource_categories, public.roadmap_stages, public.roadmap_resources TO service_role;
ALTER TABLE public.resource_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_resources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads resource categories" ON public.resource_categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Staff manage resource categories" ON public.resource_categories FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Public reads stages of published roadmaps" ON public.roadmap_stages FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_id AND r.is_published));
CREATE POLICY "Staff manage stages" ON public.roadmap_stages FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Public reads items of published roadmaps" ON public.roadmap_resources FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.roadmap_stages s JOIN public.roadmaps r ON r.id = s.roadmap_id WHERE s.id = stage_id AND r.is_published));
CREATE POLICY "Staff manage roadmap items" ON public.roadmap_resources FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE TRIGGER resource_categories_updated BEFORE UPDATE ON public.resource_categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER roadmap_stages_updated BEFORE UPDATE ON public.roadmap_stages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== Personal workspace =====
CREATE TABLE public.saved_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, opportunity_id)
);
CREATE INDEX ON public.saved_opportunities (opportunity_id);
CREATE TABLE public.saved_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_id uuid NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_id)
);
CREATE INDEX ON public.saved_resources (resource_id);
CREATE TABLE public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id uuid REFERENCES public.opportunities(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  status public.application_status NOT NULL DEFAULT 'planning',
  applied_on date,
  personal_deadline date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.applications (user_id);
CREATE INDEX ON public.applications (opportunity_id);
CREATE TABLE public.application_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.application_notes (application_id);
CREATE INDEX ON public.application_notes (user_id);
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.notifications (user_id, created_at DESC);
CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_categories text[] NOT NULL DEFAULT '{}',
  preferred_countries text[] NOT NULL DEFAULT '{}',
  email_notifications boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['saved_opportunities','saved_resources','applications','application_notes','user_preferences'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Owner manages own rows" ON public.%I FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())', t);
  END LOOP;
END $$;
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Owner marks notifications" ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owner deletes notifications" ON public.notifications FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Note belongs to own application" ON public.application_notes AS RESTRICTIVE FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.applications a WHERE a.id = application_id AND a.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.applications a WHERE a.id = application_id AND a.user_id = auth.uid()));
CREATE TRIGGER applications_updated BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER application_notes_updated BEFORE UPDATE ON public.application_notes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER user_preferences_updated BEFORE UPDATE ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== Organization submissions =====
CREATE TABLE public.organization_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  submitted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  details text CHECK (char_length(details) <= 20000),
  official_url text CHECK (official_url ~ '^https://'),
  deadline date,
  status public.review_status NOT NULL DEFAULT 'pending',
  reviewer_notes text,
  opportunity_id uuid REFERENCES public.opportunities(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.organization_submissions (organization_id);
CREATE INDEX ON public.organization_submissions (submitted_by);
CREATE INDEX ON public.organization_submissions (opportunity_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_submissions TO authenticated;
GRANT ALL ON public.organization_submissions TO service_role;
ALTER TABLE public.organization_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members and staff read submissions" ON public.organization_submissions FOR SELECT TO authenticated USING (public.is_org_member(auth.uid(), organization_id) OR public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()));
CREATE POLICY "Members submit pending" ON public.organization_submissions FOR INSERT TO authenticated WITH CHECK (public.is_org_member(auth.uid(), organization_id) AND submitted_by = auth.uid() AND status = 'pending' AND opportunity_id IS NULL);
CREATE POLICY "Members edit pending" ON public.organization_submissions FOR UPDATE TO authenticated USING (public.is_org_member(auth.uid(), organization_id) AND status = 'pending') WITH CHECK (status = 'pending' AND opportunity_id IS NULL);
CREATE POLICY "Staff review submissions" ON public.organization_submissions FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid())) WITH CHECK (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()));
CREATE TRIGGER organization_submissions_updated BEFORE UPDATE ON public.organization_submissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== Administration =====
CREATE TABLE public.content_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL CHECK (char_length(content_type) <= 60),
  content_id uuid NOT NULL,
  reviewer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status public.review_status NOT NULL DEFAULT 'pending',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.content_reviews (content_type, content_id);
CREATE INDEX ON public.content_reviews (reviewer_id);
GRANT SELECT, INSERT, UPDATE ON public.content_reviews TO authenticated;
GRANT ALL ON public.content_reviews TO service_role;
ALTER TABLE public.content_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff manage content reviews" ON public.content_reviews FOR ALL TO authenticated USING (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid())) WITH CHECK (public.is_staff(auth.uid()) OR public.is_reviewer(auth.uid()));
CREATE TRIGGER content_reviews_updated BEFORE UPDATE ON public.content_reviews FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid,
  action text NOT NULL,
  table_name text NOT NULL,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.audit_logs (created_at DESC);
CREATE INDEX ON public.audit_logs (actor_id);
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super admins read audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'super_admin'));

CREATE OR REPLACE FUNCTION public.write_audit_log() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE rec jsonb := to_jsonb(COALESCE(NEW, OLD));
BEGIN
  IF TG_TABLE_NAME = 'opportunities' AND TG_OP = 'UPDATE'
     AND NEW.status IS NOT DISTINCT FROM OLD.status
     AND NEW.is_verified_source IS NOT DISTINCT FROM OLD.is_verified_source THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  VALUES (auth.uid(), TG_OP, TG_TABLE_NAME, rec->>'id',
          CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END,
          CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END);
  RETURN COALESCE(NEW, OLD);
END; $$;
REVOKE EXECUTE ON FUNCTION public.write_audit_log() FROM public, anon, authenticated;
CREATE TRIGGER audit_user_roles AFTER INSERT OR UPDATE OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.write_audit_log();
CREATE TRIGGER audit_opportunities AFTER UPDATE OR DELETE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.write_audit_log();
CREATE TRIGGER audit_verifications AFTER INSERT OR DELETE ON public.opportunity_verifications FOR EACH ROW EXECUTE FUNCTION public.write_audit_log();
CREATE TRIGGER audit_organizations AFTER DELETE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.write_audit_log();
CREATE TRIGGER audit_submissions AFTER DELETE ON public.organization_submissions FOR EACH ROW EXECUTE FUNCTION public.write_audit_log();

CREATE TABLE public.site_settings (
  key text PRIMARY KEY CHECK (key ~ '^[a-z0-9_]+$'),
  value jsonb NOT NULL,
  is_public boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads public settings" ON public.site_settings FOR SELECT TO anon USING (is_public);
CREATE POLICY "Users read public settings or admin" ON public.site_settings FOR SELECT TO authenticated USING (is_public OR public.is_admin(auth.uid()));
CREATE POLICY "Admins manage settings" ON public.site_settings FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE TRIGGER site_settings_updated BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== Newsletter and sponsorship =====
CREATE TABLE public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL CHECK (char_length(email) <= 254 AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX newsletter_email_unique ON public.newsletter_subscribers (lower(email));
GRANT INSERT ON public.newsletter_subscribers TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.newsletter_subscribers TO authenticated;
GRANT ALL ON public.newsletter_subscribers TO service_role;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone subscribes" ON public.newsletter_subscribers FOR INSERT TO anon, authenticated WITH CHECK (confirmed_at IS NULL AND unsubscribed_at IS NULL);
CREATE POLICY "Admins manage subscribers" ON public.newsletter_subscribers FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE TABLE public.sponsored_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid REFERENCES public.opportunities(id) ON DELETE CASCADE,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Sponsored',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ends_after_start CHECK (ends_at > starts_at),
  CONSTRAINT has_target CHECK (num_nonnulls(opportunity_id, organization_id) >= 1)
);
CREATE INDEX ON public.sponsored_listings (opportunity_id);
CREATE INDEX ON public.sponsored_listings (organization_id);
GRANT SELECT ON public.sponsored_listings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sponsored_listings TO authenticated;
GRANT ALL ON public.sponsored_listings TO service_role;
ALTER TABLE public.sponsored_listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads active sponsorships" ON public.sponsored_listings FOR SELECT TO anon, authenticated USING (is_active AND now() BETWEEN starts_at AND ends_at);
CREATE POLICY "Admins manage sponsorships" ON public.sponsored_listings FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE TRIGGER sponsored_listings_updated BEFORE UPDATE ON public.sponsored_listings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ===== Expiry =====
CREATE OR REPLACE FUNCTION public.expire_opportunities() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  UPDATE public.opportunities SET status = 'expired'
  WHERE status IN ('open','closing_soon') AND deadline IS NOT NULL AND deadline < current_date;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END; $$;
REVOKE EXECUTE ON FUNCTION public.expire_opportunities() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_opportunities() TO service_role;

CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('expire-opportunities-daily', '5 0 * * *', 'SELECT public.expire_opportunities();');

-- ===== Reference data =====
INSERT INTO public.opportunity_categories (slug, name, sort_order) VALUES
  ('jobs','Jobs',1),('internships','Internships',2),('scholarships','Scholarships',3),
  ('fellowships','Fellowships',4),('grants','Grants',5),('other','Other',6);
INSERT INTO public.resource_categories (slug, name, sort_order) VALUES
  ('official-portals','Official Portals',1),('learning','Learning & Digital Skills',2),
  ('career','Career Development',3),('funding','Funding & Grants',4),('other','Other',5);
INSERT INTO public.site_settings (key, value, is_public) VALUES
  ('site_name','"OPPORVANTA"',true),
  ('tagline','"Discover Opportunities. Build Your Future."',true),
  ('closing_soon_days','14',true),
  ('registration_open','false',true);