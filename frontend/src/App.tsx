import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { graphQL } from "./api";
import BrandLogo from "./BrandLogo";
import ChatAssistant from "./ChatAssistant";
import type { AssistantTarget } from "./ChatAssistant";
import LandingPage from "./LandingPage";
import { LanguageSelector, LocalizedContent, translateText } from "./locales/ar-TN";
import type {
  Account,
  AdminDashboard,
  Brand,
  CapabilityOptionType,
  PoolBatch,
  PoolStatus,
  ProductType,
  ProductionSpec,
  WorkspaceData,
} from "./types";

const TOKEN_KEY = "packpool.auth.token";
const SESSION_TOKEN_KEY = "packpool.auth.session-token";
const ACCOUNT_FIELDS = "id email fullName phone platformRole enabled";
const AUTH_FIELDS = `token expiresAt account { ${ACCOUNT_FIELDS} }`;

const QUERIES = {
  me: `query { me { ${ACCOUNT_FIELDS} } }`,
  brands: `query { myBrands { id name legalName taxId contactEmail contactPhone addressLine city countryCode status members { id email fullName role } } }`,
  factories: `query { factories { id name legalName taxId contactEmail contactPhone city countryCode verificationStatus setupConstraints capabilities { id productType minQuantity maxQuantity minWidthMm maxWidthMm minHeightMm maxHeightMm notes options { optionType optionValue } } } }`,
  specs: `query { productionSpecs { id productType material widthMm heightMm depthMm thicknessMm printingTechnology finish adhesiveType cuttingType colorRequirements attributesJson specHash } }`,
  pools: `query { poolBatches { id status factoryApprovalStatus targetQuantity maxQuantity currentQuantity currency setupCost deadline productionSpec { id productType material widthMm heightMm depthMm thicknessMm printingTechnology finish adhesiveType cuttingType colorRequirements attributesJson specHash } factory { id name legalName taxId contactEmail city countryCode verificationStatus setupConstraints capabilities { id productType minQuantity maxQuantity minWidthMm maxWidthMm minHeightMm maxHeightMm notes options { optionType optionValue } } } pricingTiers { minQuantity maxQuantity factoryUnitCost marginRate customerUnitPrice } transitions { fromStatus toStatus actorName reason createdAt } } }`,
  dashboard: `query { adminDashboard { userCount brandCount factoryCount poolCount pendingFactories } }`,
  users: `query { adminUsers { ${ACCOUNT_FIELDS} } }`,
};

const PRODUCT_TYPES = ["LABEL", "PAPER_BAG", "CARDBOARD_PACKAGING", "PRODUCT_BOX", "OTHER"];

type AuthResult = { token: string; expiresAt: string; account: Account };
type RegistrationAccountType = "BUSINESS_USER" | "FACTORY_MANAGER";
type Page = "overview" | "brands" | "factories" | "specs" | "pools" | "admin";
type ConfirmationAction = {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  run: () => Promise<boolean>;
};

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(SESSION_TOKEN_KEY) ?? "");
  const [account, setAccount] = useState<Account | null>(null);
  const [checking, setChecking] = useState(Boolean(token));
  const [publicScreen, setPublicScreen] = useState<"landing" | "auth">("landing");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [initialAccountType, setInitialAccountType] = useState<RegistrationAccountType>("BUSINESS_USER");

  useEffect(() => {
    if (publicScreen !== "landing" || !window.location.hash) return;
    const targetId = decodeURIComponent(window.location.hash.slice(1));
    requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" }));
  }, [publicScreen]);

  function openAuth(mode: "login" | "register", accountType: RegistrationAccountType = "BUSINESS_USER") {
    setAuthMode(mode);
    setInitialAccountType(accountType);
    setPublicScreen("auth");
  }

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    graphQL<{ me: Account }>(QUERIES.me, token)
      .then(({ me }) => setAccount(me))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(SESSION_TOKEN_KEY);
        setToken("");
        setAccount(null);
      })
      .finally(() => setChecking(false));
  }, [token]);

  function signIn(result: AuthResult, rememberMe: boolean) {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    (rememberMe ? localStorage : sessionStorage).setItem(rememberMe ? TOKEN_KEY : SESSION_TOKEN_KEY, result.token);
    setAccount(result.account);
    setToken(result.token);
  }

  function signOut() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    setToken("");
    setAccount(null);
    setPublicScreen("landing");
  }

  function navigatePublic(target: AssistantTarget) {
    if (target === "LANDING") {
      setPublicScreen("landing");
      window.location.hash = "home";
    } else if (target === "HOW_IT_WORKS" || target === "BUSINESSES" || target === "FACTORIES") {
      setPublicScreen("landing");
      window.location.hash = target === "HOW_IT_WORKS" ? "how-it-works" : target.toLowerCase();
    } else if (target === "LOGIN") {
      openAuth("login");
    } else if (target === "SIGNUP_FACTORY") {
      openAuth("register", "FACTORY_MANAGER");
    } else if (target === "SIGNUP_BUSINESS") {
      openAuth("register", "BUSINESS_USER");
    }
  }

  if (checking) {
    return <LocalizedContent><div className="boot-screen"><span className="spinner" /> Connecting to PackPool</div></LocalizedContent>;
  }
  if (!token || !account) {
    if (publicScreen === "landing") {
      return (
        <LocalizedContent>
        <>
          <LandingPage
            onStartPooling={(accountType) => openAuth("register", accountType)}
            onSignIn={() => openAuth("login")}
          />
          <ChatAssistant currentPage="LANDING" onNavigate={navigatePublic} />
        </>
        </LocalizedContent>
      );
    }
    return (
      <LocalizedContent>
        <>
          <AuthScreen
            key={`${authMode}-${initialAccountType}`}
            initialMode={authMode}
            initialAccountType={initialAccountType}
            onAuthenticated={signIn}
            onBackToHome={() => setPublicScreen("landing")}
          />
          <ChatAssistant
            currentPage="AUTH"
            onNavigate={(target) => {
              if (target === "LANDING" || target === "HOW_IT_WORKS" || target === "BUSINESSES" || target === "FACTORIES") navigatePublic(target);
              else if (target === "LOGIN") openAuth("login");
              else if (target === "SIGNUP_FACTORY") openAuth("register", "FACTORY_MANAGER");
              else if (target === "SIGNUP_BUSINESS") openAuth("register", "BUSINESS_USER");
            }}
          />
        </>
      </LocalizedContent>
    );
  }
  return <Workspace token={token} account={account} onSignOut={signOut} />;
}

function AuthScreen({
  initialMode,
  initialAccountType,
  onAuthenticated,
  onBackToHome,
}: {
  initialMode: "login" | "register";
  initialAccountType: RegistrationAccountType;
  onAuthenticated: (result: AuthResult, rememberMe: boolean) => void;
  onBackToHome: () => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const [accountType, setAccountType] = useState<RegistrationAccountType>(initialAccountType);
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "register" && registerStep === 1) {
      setRegisterStep(2);
      setError("");
      return;
    }

    setBusy(true);
    setError("");
    const input: Record<string, string> = { email, password };
    if (mode === "register") Object.assign(input, { fullName, accountType });
    const field = mode === "login" ? "login" : "register";
    const document = mode === "login"
      ? `mutation($input: LoginInput!) { login(input: $input) { ${AUTH_FIELDS} } }`
      : `mutation($input: RegisterInput!) { register(input: $input) { ${AUTH_FIELDS} } }`;
    try {
      const result = await graphQL<Record<string, AuthResult>>(document, undefined, { input });
      const authResult = result[field];
      if (!authResult) throw new Error("The server did not return an authentication result");
      onAuthenticated(authResult, mode === "register" || rememberMe);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <LocalizedContent>
    <main className="auth-layout">
      <section className="auth-intro" aria-labelledby="auth-headline">
        <div className="auth-intro-top">
          <div className="brand-lockup">
            <button className="brand-home-link" type="button" onClick={onBackToHome} aria-label="Go to PackPool home">
              <BrandLogo theme="dark" />
            </button>
          </div>
          <LanguageSelector />
        </div>
        <div className="auth-intro-content">
          <p className="eyebrow">COLLECTIVE MANUFACTURING</p>
          <h1 id="auth-headline">One shared run.<br /><em>More possibility.</em></h1>
          <p className="intro-copy">A considered workspace for businesses and factories building production volume together.</p>
          <div className="auth-pooling-visual" role="img" aria-label="Several brand requirements align to one shared production brief">
            <div className="auth-visual-heading"><span>SEPARATE REQUIREMENTS</span><span>ONE STANDARD</span></div>
            <div className="auth-visual-inputs"><span>BRAND 01</span><span>BRAND 02</span><span>BRAND 03</span></div>
            <div className="auth-visual-connector" aria-hidden="true"><i /><i /><i /></div>
            <div className="auth-visual-output">
              <BrandLogo variant="mark" theme="dark" />
              <div><span>SHARED PRODUCTION POOL</span><strong>One coordinated run</strong></div>
              <span className="auth-visual-arrow" aria-hidden="true">↗</span>
            </div>
          </div>
        </div>
        <p className="intro-foot"><span className="status-dot" /> Secure access to your production workspace</p>
      </section>
      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-card">
          <button className="auth-back" type="button" onClick={onBackToHome}><span aria-hidden="true">←</span> Back to PackPool</button>
          <div className="auth-tabs" role="tablist" aria-label="Account access">
            <button
              type="button"
              role="tab"
              id="login-tab"
              aria-controls="auth-form"
              aria-selected={mode === "login"}
              className={mode === "login" ? "active" : ""}
              onClick={() => { setMode("login"); setRegisterStep(1); setError(""); }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              id="register-tab"
              aria-controls="auth-form"
              aria-selected={mode === "register"}
              className={mode === "register" ? "active" : ""}
              onClick={() => { setMode("register"); setRegisterStep(1); setError(""); }}
            >
              Create account
            </button>
          </div>
          {mode === "register" && <div className="auth-stepper" aria-label={`Registration step ${registerStep} of 2`}>
            <div className={registerStep === 1 ? "active" : "complete"}><span>01</span><small>Your details</small></div>
            <i aria-hidden="true" />
            <div className={registerStep === 2 ? "active" : ""}><span>02</span><small>Workspace type</small></div>
          </div>}
          <div className="auth-card-heading">
            <p className="eyebrow">{mode === "login" ? "WELCOME BACK" : registerStep === 1 ? "GET STARTED" : "YOUR WORKSPACE"}</p>
            <h2 id="auth-title">{mode === "login" ? "Sign in to PackPool" : registerStep === 1 ? "Create your account" : "Choose your workspace"}</h2>
            <p className="auth-description">{mode === "login"
              ? "Continue to your production workspace."
              : registerStep === 1
                ? "Start with your personal details. You can set up a brand or factory profile after registration."
                : "Select how you’ll participate in collective production."}</p>
          </div>
          <form id="auth-form" role="tabpanel" onSubmit={submit} className="stack-form" aria-busy={busy} aria-labelledby={`${mode}-tab`}>
            {mode === "register" && registerStep === 1 && (
              <>
                <label htmlFor="register-name">Full name<input id="register-name" name="fullName" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={150} /></label>
                <label htmlFor="register-email">Email address<input id="register-email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={255} /></label>
                <label htmlFor="register-password">Password
                  <span className="password-field">
                    <input id="register-password" name="password" type={passwordVisible ? "text" : "password"} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={10} maxLength={128} />
                    <button className="password-toggle" type="button" onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? "Hide password" : "Show password"}>{passwordVisible ? "Hide" : "Show"}</button>
                  </span>
                </label>
                <p className="field-hint">Use at least 10 characters.</p>
              </>
            )}
            {mode === "register" && registerStep === 2 && (
              <>
                <fieldset className="role-picker">
                  <legend>What best describes your work?</legend>
                  <div className="role-options">
                    <label className={`role-option ${accountType === "BUSINESS_USER" ? "selected" : ""}`}>
                      <input type="radio" name="accountType" value="BUSINESS_USER" checked={accountType === "BUSINESS_USER"} onChange={() => setAccountType("BUSINESS_USER")} />
                      <span className="role-option-icon" aria-hidden="true">B</span>
                      <span className="role-option-copy"><strong>Brand or business</strong><small>Manage brand profiles and coordinate production demand.</small></span>
                    </label>
                    <label className={`role-option ${accountType === "FACTORY_MANAGER" ? "selected" : ""}`}>
                      <input type="radio" name="accountType" value="FACTORY_MANAGER" checked={accountType === "FACTORY_MANAGER"} onChange={() => setAccountType("FACTORY_MANAGER")} />
                      <span className="role-option-icon factory" aria-hidden="true">F</span>
                      <span className="role-option-copy"><strong>Factory manager</strong><small>Share manufacturing capabilities and review pool requests.</small></span>
                    </label>
                  </div>
                </fieldset>
                <div className="auth-profile-summary"><span>ACCOUNT DETAILS</span><strong>{fullName}</strong><small>{email}</small></div>
              </>
            )}
            {mode === "login" && (
              <>
                <label htmlFor="login-email">Email address<input id="login-email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={255} /></label>
                <label htmlFor="login-password">Password
                  <span className="password-field">
                    <input id="login-password" name="password" type={passwordVisible ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={128} />
                    <button className="password-toggle" type="button" onClick={() => setPasswordVisible((visible) => !visible)} aria-label={passwordVisible ? "Hide password" : "Show password"}>{passwordVisible ? "Hide" : "Show"}</button>
                  </span>
                </label>
                <div className="auth-options">
                  <label className="remember-option"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /> Remember me on this device</label>
                </div>
                <p className="auth-capability-note">Password recovery is not available in this service. Contact your workspace administrator if you need help.</p>
              </>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="auth-form-actions">
              {mode === "register" && registerStep === 2 && <button className="button button-secondary" type="button" onClick={() => { setRegisterStep(1); setError(""); }}>Back</button>}
              <button className="button button-primary full-width" type="submit" disabled={busy}>
                {busy ? "Please wait…" : mode === "login" ? "Sign in" : registerStep === 1 ? "Continue" : "Create account"}
                {!busy && <span aria-hidden="true">↗</span>}
              </button>
            </div>
          </form>
          <p className="auth-note">{mode === "login" ? "Access is protected by your PackPool account." : "Your account type can be selected here; profile details are managed in your workspace."}</p>
        </div>
      </section>
    </main>
    </LocalizedContent>
  );
}

function Workspace({
  token,
  account,
  onSignOut,
}: {
  token: string;
  account: Account;
  onSignOut: () => void;
}) {
  const [page, setPage] = useState<Page>("overview");
  const [data, setData] = useState<WorkspaceData>({
    brands: [],
    factories: [],
    productionSpecs: [],
    pools: [],
  });
  const [busy, setBusy] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "connected" | "offline">("connecting");

  const refresh = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const [brandResult, factoryResult, specResult, poolResult] = await Promise.all([
        graphQL<{ myBrands: WorkspaceData["brands"] }>(QUERIES.brands, token),
        graphQL<{ factories: WorkspaceData["factories"] }>(QUERIES.factories, token),
        graphQL<{ productionSpecs: ProductionSpec[] }>(QUERIES.specs, token),
        graphQL<{ poolBatches: PoolBatch[] }>(QUERIES.pools, token),
      ]);
      const next: WorkspaceData = {
        brands: brandResult.myBrands,
        factories: factoryResult.factories,
        productionSpecs: specResult.productionSpecs,
        pools: poolResult.poolBatches,
      };
      if (account.platformRole === "ADMIN") {
        const [dashboard, userList] = await Promise.all([
          graphQL<{ adminDashboard: AdminDashboard }>(QUERIES.dashboard, token),
          graphQL<{ adminUsers: Account[] }>(QUERIES.users, token),
        ]);
        next.adminDashboard = dashboard.adminDashboard;
        next.users = userList.adminUsers;
      }
      setData(next);
      setConnectionStatus("connected");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load workspace data");
      setConnectionStatus("offline");
    } finally {
      setBusy(false);
      setHasLoaded(true);
    }
  }, [account.platformRole, token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const pages = useMemo(() => {
    const items: { id: Page; label: string }[] = [
      { id: "overview", label: "Overview" },
      { id: "brands", label: "Brands" },
      { id: "factories", label: "Factories" },
      { id: "specs", label: "Specifications" },
      { id: "pools", label: "Production pools" },
    ];
    if (account.platformRole === "ADMIN") {
      items.push({ id: "admin", label: "Administration" });
    }
    return items;
  }, [account.platformRole]);

  async function mutate<T>(document: string, variables?: Record<string, unknown>): Promise<T | undefined> {
    setError("");
    setNotice("");
    try {
      const result = await graphQL<T>(document, token, variables);
      setNotice("Saved successfully.");
      await refresh();
      return result;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The action failed");
      return undefined;
    }
  }

  const assistantPage = ({
    overview: "OVERVIEW",
    brands: "BRANDS",
    factories: "FACTORIES",
    specs: "SPECIFICATIONS",
    pools: "PRODUCTION_POOLS",
    admin: "ADMIN",
  } as const)[page];

  function navigateWorkspace(target: AssistantTarget) {
    const destinations: Partial<Record<AssistantTarget, Page>> = {
      LANDING: "overview",
      OVERVIEW: "overview",
      BRANDS: "brands",
      FACTORIES: "factories",
      SPECIFICATIONS: "specs",
      PRODUCTION_POOLS: "pools",
      ADMIN: "admin",
    };
    const destination = destinations[target];
    if (destination && pages.some((item) => item.id === destination)) setPage(destination);
  }

  return (
    <LocalizedContent>
    <div className="app-shell">
      <aside className="sidebar">
        <button className="side-logo" type="button" onClick={() => setPage("overview")} aria-label="Go to PackPool overview">
          <BrandLogo variant="compact" theme="dark" />
          <span className="side-brand-copy"><strong>PackPool</strong><small>COLLECTIVE PRODUCTION</small></span>
        </button>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {pages.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={page === item.id ? "nav-item selected" : "nav-item"}
              aria-current={page === item.id ? "page" : undefined}
              onClick={() => setPage(item.id)}
            >
              <span className="nav-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span>{item.label}</span>
              {item.id === "admin" && <span className="nav-pill">ADMIN</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-row">
            <div className="avatar">{initials(account.fullName)}</div>
            <div className="profile-text"><strong>{account.fullName}</strong><span>{humanize(account.platformRole)}</span></div>
            <button className="signout-button" type="button" onClick={onSignOut}>Sign out</button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>PackPool</span><b>/</b><strong>{pages.find((item) => item.id === page)?.label}</strong></div>
          <div className="topbar-right">
            <LanguageSelector />
            <span className={`connection-indicator connection-${connectionStatus}`} role="status">
              <i />{connectionStatus === "connected" ? "Live data" : connectionStatus === "offline" ? "Connection issue" : "Connecting"}
            </span>
            <button className="icon-button refresh-button" type="button" aria-label="Refresh workspace data" title="Refresh data" onClick={() => void refresh()}>↻</button>
          </div>
        </header>
        <div className="page-content">
          {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")}>×</button></div>}
          {error && <div className="error-banner" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}
          {busy && hasLoaded && <div className="loading-line" role="status"><span /> Syncing workspace data…</div>}
          {!hasLoaded ? <WorkspaceSkeleton /> : (
            <>
              {page === "overview" && <Overview data={data} account={account} goTo={setPage} />}
              {page === "brands" && <BrandsPage data={data} account={account} mutate={mutate} />}
              {page === "factories" && <FactoriesPage data={data} account={account} mutate={mutate} />}
              {page === "specs" && <SpecsPage data={data} mutate={mutate} />}
              {page === "pools" && <PoolsPage data={data} account={account} mutate={mutate} />}
              {page === "admin" && account.platformRole === "ADMIN" && <AdminPage data={data} mutate={mutate} />}
            </>
          )}
        </div>
      </main>
    </div>
    <ChatAssistant
      currentPage={assistantPage}
      token={token}
      onNavigate={navigateWorkspace}
    />
    </LocalizedContent>
  );
}

function WorkspaceSkeleton() {
  return (
    <LocalizedContent>
    <div className="workspace-skeleton" aria-label="Loading workspace" aria-busy="true">
      <span className="sr-only">Loading your workspace data</span>
      <div className="skeleton-heading"><i /><i /><i /></div>
      <div className="skeleton-metrics">{[0, 1, 2, 3].map((item) => <i key={item} />)}</div>
      <div className="skeleton-panels"><i /><i /></div>
    </div>
    </LocalizedContent>
  );
}

function Overview({ data, account, goTo }: { data: WorkspaceData; account: Account; goTo: (page: Page) => void }) {
  const activePools = data.pools
    .filter((pool) => !["COMPLETED", "EXPIRED", "CANCELLED"].includes(pool.status))
    .sort((left, right) => left.deadline.localeCompare(right.deadline));
  const volumePools = activePools.filter((pool) => ["OPEN", "PENDING_FACTORY_APPROVAL", "READY_TO_LOCK"].includes(pool.status));
  const verifiedFactories = data.factories.filter((factory) => factory.verificationStatus === "VERIFIED");
  const pendingReviews = data.pools.filter((pool) => pool.factoryApprovalStatus === "PENDING");
  const inProductionPools = data.pools.filter((pool) => pool.status === "IN_PRODUCTION");
  const capabilityCount = data.factories.reduce((count, factory) => count + factory.capabilities.length, 0);
  const pooledQuantity = volumePools.reduce((total, pool) => total + pool.currentQuantity, 0);
  const targetQuantity = volumePools.reduce((total, pool) => total + pool.targetQuantity, 0);
  const recentActivity = data.pools
    .flatMap((pool) => pool.transitions.map((transition) => ({ pool, transition })))
    .sort((left, right) => right.transition.createdAt.localeCompare(left.transition.createdAt))
    .slice(0, 4);
  const isFactory = account.platformRole === "FACTORY_MANAGER";

  return (
    <LocalizedContent>
    <>
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">{isFactory ? "FACTORY OPERATIONS" : "YOUR PRODUCTION WORKSPACE"}</p>
          <h1>{isFactory ? "Welcome to your production desk," : "Welcome back,"} {account.fullName.split(" ")[0]}.</h1>
          <p className="page-description">{isFactory ? "Review shared production requests and follow the pools visible to your account." : "A live view of your shared production network and current pool activity."}</p>
        </div>
        <button className="button button-primary" type="button" onClick={() => goTo("pools")}>
          {isFactory ? "Review pool requests" : "Explore production pools"} <span aria-hidden="true">↗</span>
        </button>
      </div>

      <div className="stat-grid dashboard-stats">
        {isFactory ? (
          <>
            <StatCard label="Awaiting review" value={pendingReviews.length} detail="Factory approvals pending" icon="01" tone="lime" />
            <StatCard label="In production" value={inProductionPools.length} detail="Pools in production status" icon="02" tone="blue" />
            <StatCard label="Capabilities" value={capabilityCount} detail="Across visible factory profiles" icon="03" tone="sand" />
            <StatCard label="Artwork review" value="—" detail="Artwork workflow not available" icon="04" tone="muted" />
          </>
        ) : (
          <>
            <StatCard label="Active pools" value={activePools.length} detail="Across open and production stages" icon="01" tone="lime" />
            <StatCard label="Brand profiles" value={data.brands.length} detail="Visible to your account" icon="02" tone="blue" />
            <StatCard label="Verified factories" value={verifiedFactories.length} detail="Ready to review production" icon="03" tone="sand" />
            <StatCard label="Savings estimate" value="—" detail="No standalone price benchmark available" icon="04" tone="muted" />
          </>
        )}
      </div>

      <div className="dashboard-layout">
        <div className="dashboard-main-column">
          <section className="dashboard-panel">
            <div className="dashboard-panel-heading">
              <div><p className="eyebrow">LIVE PIPELINE</p><h2>Production pools</h2></div>
              <button className="text-link" type="button" onClick={() => goTo("pools")}>View all <span aria-hidden="true">↗</span></button>
            </div>
            {activePools.length ? (
              <div className="pool-grid dashboard-pool-grid">
                {activePools.slice(0, 2).map((pool) => <PoolCard key={pool.id} pool={pool} />)}
              </div>
            ) : (
              <EmptyState title="No active pools yet" copy="Production pools available to your account will appear here as soon as they are created." />
            )}
          </section>

          <section className="workflow-notice">
            <div className="workflow-notice-mark" aria-hidden="true">↗</div>
            <div>
              <span className="notice-kicker">{isFactory ? "FACTORY WORKFLOW" : "ORDER WORKFLOW"}</span>
              <h2>{isFactory ? "Factory approvals are available; artwork review is not" : "Order tracking is not connected yet"}</h2>
              <p>{isFactory
                ? "You can review pool approval status and available production stages. Artwork submissions and order-level production details are not part of the current service."
                : "Pool quantities and production stages are available. Order placement and individual order status are not part of the current service."}</p>
            </div>
            <span className="feature-status">{isFactory ? "ARTWORK NOT AVAILABLE" : "ORDERS NOT AVAILABLE"}</span>
          </section>
        </div>

        <aside className="dashboard-rail">
          <section className="rail-panel volume-summary">
            <div className="dashboard-panel-heading">
              <div><p className="eyebrow">COLLECTIVE DEMAND</p><h2>Active-pool volume</h2></div>
              <span className="live-mark"><i /> LIVE</span>
            </div>
            <strong className="volume-total">{formatNumber(pooledQuantity)} <small>units</small></strong>
            <div className="progress-label"><span>Aggregated toward active-pool targets</span><strong>{formatNumber(targetQuantity)}</strong></div>
            <div className="progress-track" role="progressbar" aria-label="Active pool quantity progress" aria-valuemin={0} aria-valuemax={targetQuantity || 1} aria-valuenow={Math.min(pooledQuantity, targetQuantity)}>
              <span style={{ width: `${targetQuantity ? Math.min(100, pooledQuantity / targetQuantity * 100) : 0}%` }} />
            </div>
          </section>

          <section className="rail-panel activity-panel">
            <div className="dashboard-panel-heading">
              <div><p className="eyebrow">FROM YOUR POOLS</p><h2>Recent activity</h2></div>
            </div>
            {recentActivity.length ? (
              <ol className="activity-list">
                {recentActivity.map(({ pool, transition }) => (
                  <li className="activity-item" key={`${pool.id}-${transition.createdAt}-${transition.toStatus}`}>
                    <span className="activity-dot" aria-hidden="true" />
                    <div>
                      <strong>{humanize(transition.toStatus)}</strong>
                      <p>{pool.productionSpec.material} · {humanize(pool.productionSpec.productType)}</p>
                      <time dateTime={transition.createdAt}>{new Date(transition.createdAt).toLocaleDateString("ar-TN")}</time>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rail-empty">Pool status changes will appear here when activity is recorded.</p>
            )}
          </section>
        </aside>
      </div>
    </>
    </LocalizedContent>
  );
}

function BrandsPage({
  data,
  account,
  mutate,
}: {
  data: WorkspaceData;
  account: Account;
  mutate: <T>(document: string, variables?: Record<string, unknown>) => Promise<T | undefined>;
}) {
  async function createBrand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(event.currentTarget);
    const input = {
      name: String(form.get("name")),
      contactEmail: String(form.get("contactEmail")),
      legalName: optional(form.get("legalName")),
      taxId: optional(form.get("taxId")),
      contactPhone: optional(form.get("contactPhone")),
      addressLine: optional(form.get("addressLine")),
      city: optional(form.get("city")),
      countryCode: String(form.get("countryCode") || "TN"),
    };
    if (await mutate(`mutation($input: BrandInput!) { createBrand(input: $input) { id } }`, { input })) formElement.reset();
  }

  return (
    <LocalizedContent>
    <>
      <PageHeading eyebrow="BRAND DIRECTORY" title="Brands" description="Manage the business profiles that participate in collective production." />
      {account.platformRole === "BUSINESS_USER" && <Panel title="Create a brand">
        <form className="form-grid" onSubmit={createBrand}>
          <Field label="Brand name"><input name="name" required maxLength={150} /></Field>
          <Field label="Contact email"><input name="contactEmail" type="email" required /></Field>
          <Field label="Legal name"><input name="legalName" /></Field>
          <Field label="Tax ID"><input name="taxId" /></Field>
          <Field label="Phone"><input name="contactPhone" /></Field>
          <Field label="Address"><input name="addressLine" /></Field>
          <Field label="City"><input name="city" /></Field>
          <Field label="Country code"><input name="countryCode" defaultValue="TN" maxLength={2} /></Field>
          <div className="form-actions"><button className="button button-primary" type="submit">Create brand <span>→</span></button></div>
        </form>
      </Panel>}
      <div className="section-row"><div><p className="eyebrow">YOUR ORGANIZATIONS</p><h2>{data.brands.length} {data.brands.length === 1 ? "brand" : "brands"}</h2></div></div>
      {data.brands.length ? <div className="card-grid">{data.brands.map((brand) => (
        <BrandCard key={brand.id} brand={brand} mutate={mutate} canManage={account.platformRole === "ADMIN" || brand.members.some((member) => member.email === account.email && member.role === "BUSINESS_OWNER")} />
      ))}</div> : <EmptyState title="No brands yet" copy="Create a brand profile to get started." />}
    </>
    </LocalizedContent>
  );
}

function BrandCard({
  brand,
  mutate,
  canManage,
}: {
  brand: Brand;
  mutate: <T>(document: string, variables?: Record<string, unknown>) => Promise<T | undefined>;
  canManage: boolean;
}) {
  async function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(event.currentTarget);
    const input = { brandId: brand.id, email: String(form.get("email")), role: String(form.get("role")) };
    if (await mutate(`mutation($input: BrandMemberInput!) { addBrandMember(input: $input) { id } }`, { input })) formElement.reset();
  }
  return (
    <LocalizedContent>
    <article className="data-card">
      <div className="card-head"><div className="tile-icon">◈</div><StatusPill value={brand.status} /></div>
      <h3>{brand.name}</h3><p className="muted">{brand.legalName || brand.contactEmail}</p>
      <div className="card-meta"><span>{[brand.addressLine, brand.city, brand.countryCode].filter(Boolean).join(" · ") || brand.contactEmail}</span><span>{brand.members.length} members</span></div>
      <div className="member-list">{brand.members.map((member) => <div className="member-row" key={member.id}><div className="avatar tiny">{initials(member.fullName)}</div><span>{member.fullName}</span><small>{humanize(member.role)}</small></div>)}</div>
      {canManage && <form className="inline-form" onSubmit={addMember}>
        <input name="email" type="email" placeholder="Member email" aria-label="Member email" required />
        <select name="role" aria-label="Member role"><option value="BUSINESS_MEMBER">Member</option><option value="BUSINESS_OWNER">Owner</option></select>
        <button className="button button-small button-secondary" type="submit">Add</button>
      </form>}
    </article>
    </LocalizedContent>
  );
}

function FactoriesPage({
  data,
  account,
  mutate,
}: {
  data: WorkspaceData;
  account: Account;
  mutate: <T>(document: string, variables?: Record<string, unknown>) => Promise<T | undefined>;
}) {
  async function createFactory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(event.currentTarget);
    const input = {
      name: String(form.get("name")),
      legalName: optional(form.get("legalName")),
      taxId: optional(form.get("taxId")),
      contactEmail: String(form.get("contactEmail")),
      addressLine: optional(form.get("addressLine")),
      city: optional(form.get("city")),
      countryCode: String(form.get("countryCode") || "TN"),
      contactPhone: optional(form.get("contactPhone")),
      setupConstraints: optional(form.get("setupConstraints")),
    };
    if (await mutate(`mutation($input: FactoryInput!) { createFactory(input: $input) { id } }`, { input })) formElement.reset();
  }
  async function addCapability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(event.currentTarget);
    const optionFields: { name: string; optionType: CapabilityOptionType }[] = [
      { name: "materialOption", optionType: "MATERIAL" },
      { name: "printingOption", optionType: "PRINTING_TECHNOLOGY" },
      { name: "finishOption", optionType: "FINISH" },
      { name: "adhesiveOption", optionType: "ADHESIVE_TYPE" },
      { name: "cuttingOption", optionType: "CUTTING_TYPE" },
    ];
    const options = optionFields.flatMap(({ name, optionType }) => {
      const optionValue = optional(form.get(name));
      return optionValue ? [{ optionType, optionValue }] : [];
    });
    const minWidth = optional(form.get("minWidthMm"));
    const maxWidth = optional(form.get("maxWidthMm"));
    const minHeight = optional(form.get("minHeightMm"));
    const maxHeight = optional(form.get("maxHeightMm"));
    const input = {
      factoryId: String(form.get("factoryId")),
      productType: String(form.get("productType")),
      minQuantity: Number(form.get("minQuantity")),
      maxQuantity: Number(form.get("maxQuantity")),
      minWidthMm: minWidth === null ? null : Number(minWidth),
      maxWidthMm: maxWidth === null ? null : Number(maxWidth),
      minHeightMm: minHeight === null ? null : Number(minHeight),
      maxHeightMm: maxHeight === null ? null : Number(maxHeight),
      notes: optional(form.get("notes")),
      options,
    };
    if (await mutate(`mutation($input: CapabilityInput!) { addFactoryCapability(input: $input) { id } }`, { input })) formElement.reset();
  }
  async function verify(factoryId: string, status: string) {
    await mutate(`mutation($factoryId: ID!, $status: VerificationStatus!) { setFactoryVerification(factoryId: $factoryId, status: $status) { id } }`, { factoryId, status });
  }

  const canCreate = account.platformRole === "FACTORY_MANAGER" || account.platformRole === "ADMIN";
  return (
    <LocalizedContent>
    <>
      <PageHeading eyebrow="PRODUCTION PARTNERS" title="Factories" description="Connect manufacturing capabilities to production specifications." />
      {canCreate && <Panel title="Add a factory">
        <form className="form-grid" onSubmit={createFactory}>
          <Field label="Factory name"><input name="name" required maxLength={150} /></Field>
          <Field label="Legal name"><input name="legalName" /></Field>
          <Field label="Tax ID"><input name="taxId" /></Field>
          <Field label="Contact email"><input name="contactEmail" type="email" required /></Field>
          <Field label="Address"><input name="addressLine" /></Field>
          <Field label="City"><input name="city" /></Field>
          <Field label="Phone"><input name="contactPhone" /></Field>
          <Field label="Country code"><input name="countryCode" defaultValue="TN" maxLength={2} /></Field>
          <Field label="Setup constraints"><input name="setupConstraints" /></Field>
          <div className="form-actions"><button className="button button-primary" type="submit">Submit factory <span>→</span></button></div>
        </form>
      </Panel>}
      {canCreate && data.factories.length > 0 && <Panel title="Add a production capability">
        <form className="form-grid" onSubmit={addCapability}>
          <Field label="Factory"><select name="factoryId" required defaultValue=""><option value="" disabled>Select factory</option>{data.factories.map((factory) => <option key={factory.id} value={factory.id}>{factory.name}</option>)}</select></Field>
          <Field label="Product type"><select name="productType">{PRODUCT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></Field>
          <Field label="Minimum quantity"><input name="minQuantity" type="number" min={1} defaultValue={1000} required /></Field>
          <Field label="Maximum quantity"><input name="maxQuantity" type="number" min={1} defaultValue={50000} required /></Field>
          <Field label="Minimum width (mm)"><input name="minWidthMm" type="number" min="0.01" step="0.01" /></Field>
          <Field label="Maximum width (mm)"><input name="maxWidthMm" type="number" min="0.01" step="0.01" /></Field>
          <Field label="Minimum height (mm)"><input name="minHeightMm" type="number" min="0.01" step="0.01" /></Field>
          <Field label="Maximum height (mm)"><input name="maxHeightMm" type="number" min="0.01" step="0.01" /></Field>
          <Field label="Materials"><input name="materialOption" placeholder="e.g. Coated paper, kraft" /></Field>
          <Field label="Printing methods"><input name="printingOption" placeholder="e.g. Digital, flexographic" /></Field>
          <Field label="Finishes"><input name="finishOption" placeholder="e.g. Matte, gloss" /></Field>
          <Field label="Adhesives"><input name="adhesiveOption" /></Field>
          <Field label="Cutting types"><input name="cuttingOption" /></Field>
          <Field label="Additional notes"><input name="notes" /></Field>
          <div className="form-actions"><button className="button button-primary" type="submit">Add capability <span>→</span></button></div>
        </form>
      </Panel>}
      <div className="section-row"><div><p className="eyebrow">NETWORK</p><h2>{data.factories.length} factories</h2></div></div>
      {data.factories.length ? <div className="card-grid">{data.factories.map((factory) => (
        <article className="data-card" key={factory.id}>
          <div className="card-head"><div className="tile-icon blue-tile">▦</div><StatusPill value={factory.verificationStatus} /></div>
          <h3>{factory.name}</h3><p className="muted">{factory.city || factory.contactEmail}</p>
          <div className="capability-list">{factory.capabilities.map((capability) => (
            <div className="capability-chip" key={capability.id}>
              <strong>{humanize(capability.productType)}</strong>
              <span>{formatNumber(capability.minQuantity)}–{formatNumber(capability.maxQuantity)} units</span>
              {(capability.minWidthMm !== null || capability.maxWidthMm !== null || capability.minHeightMm !== null || capability.maxHeightMm !== null) && (
                <small className="capability-dimensions">Dimensions: {capability.minWidthMm ?? "—"}–{capability.maxWidthMm ?? "—"} × {capability.minHeightMm ?? "—"}–{capability.maxHeightMm ?? "—"} mm</small>
              )}
              {capability.options.map((option) => <small className="capability-option" key={option.optionType}>{humanize(option.optionType)} · {option.optionValue}</small>)}
              {capability.notes && <small className="capability-notes">{capability.notes}</small>}
            </div>
          ))}</div>
          {account.platformRole === "ADMIN" && factory.verificationStatus !== "VERIFIED" && (
            <button className="button button-small button-primary full-width" onClick={() => void verify(factory.id, "VERIFIED")}>Verify factory</button>
          )}
        </article>
      ))}</div> : <EmptyState title="No factories available" copy="Factories you manage or verified manufacturing partners will appear here." />}
    </>
    </LocalizedContent>
  );
}

function SpecsPage({
  data,
  mutate,
}: {
  data: WorkspaceData;
  mutate: <T>(document: string, variables?: Record<string, unknown>) => Promise<T | undefined>;
}) {
  const [attributesError, setAttributesError] = useState("");
  async function createSpec(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(event.currentTarget);
    const attributes = String(form.get("attributes") ?? "").trim();
    if (attributes) {
      try {
        JSON.parse(attributes);
      } catch {
        setAttributesError("Attributes must be valid JSON.");
        return;
      }
    }
    setAttributesError("");
    const depth = optional(form.get("depthMm"));
    const thickness = optional(form.get("thicknessMm"));
    const input = {
      productType: String(form.get("productType")),
      material: String(form.get("material")),
      widthMm: Number(form.get("widthMm")),
      heightMm: Number(form.get("heightMm")),
      depthMm: depth === null ? null : Number(depth),
      thicknessMm: thickness === null ? null : Number(thickness),
      printingTechnology: String(form.get("printingTechnology")),
      finish: String(form.get("finish")),
      adhesiveType: optional(form.get("adhesiveType")),
      cuttingType: optional(form.get("cuttingType")),
      colorRequirements: optional(form.get("colorRequirements")),
      attributesJson: attributes || "{}",
    };
    if (await mutate(`mutation($input: ProductionSpecInput!) { createProductionSpec(input: $input) { id } }`, { input })) formElement.reset();
  }
  return (
    <LocalizedContent>
    <>
      <PageHeading eyebrow="PRODUCT DATA" title="Specifications" description="Create a normalized production brief. Specifications are immutable and can be reused across pools." />
      <Panel title="New production specification">
        <form className="form-grid" onSubmit={createSpec}>
          <Field label="Product type"><select name="productType">{PRODUCT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></Field>
          <Field label="Material"><input name="material" placeholder="e.g. Coated paper" required /></Field>
          <Field label="Width (mm)"><input name="widthMm" type="number" min="0.01" step="0.01" required /></Field>
          <Field label="Height (mm)"><input name="heightMm" type="number" min="0.01" step="0.01" required /></Field>
          <Field label="Depth (mm)"><input name="depthMm" type="number" min="0.01" step="0.01" /></Field>
          <Field label="Thickness (mm)"><input name="thicknessMm" type="number" min="0.01" step="0.01" /></Field>
          <Field label="Printing technology"><input name="printingTechnology" placeholder="e.g. Digital" required /></Field>
          <Field label="Finish"><input name="finish" placeholder="e.g. Matte" required /></Field>
          <Field label="Adhesive"><input name="adhesiveType" /></Field>
          <Field label="Cutting type"><input name="cuttingType" /></Field>
          <Field label="Color requirements"><input name="colorRequirements" /></Field>
          <Field label="Attributes (JSON)"><input name="attributes" placeholder='{"rolls": 1}' onChange={() => setAttributesError("")} aria-invalid={Boolean(attributesError)} aria-describedby={attributesError ? "attributes-error" : undefined} /></Field>
          {attributesError && <p className="form-error" id="attributes-error" role="alert">{attributesError}</p>}
          <div className="form-actions"><button className="button button-primary" type="submit">Save specification <span>→</span></button></div>
        </form>
      </Panel>
      <div className="section-row"><div><p className="eyebrow">CATALOG</p><h2>{data.productionSpecs.length} specifications</h2></div></div>
      {data.productionSpecs.length ? <div className="card-grid">{data.productionSpecs.map((spec) => (
        <article className="data-card spec-card" key={spec.id}>
          <div className="card-head"><div className="tile-icon gold-tile">◇</div><span className="subtle-tag">{humanize(spec.productType)}</span></div>
          <h3>{spec.material}</h3><p className="muted">{spec.widthMm} × {spec.heightMm}{spec.depthMm ? ` × ${spec.depthMm}` : ""} mm{spec.thicknessMm ? ` · ${spec.thicknessMm} mm thick` : ""}</p>
          <div className="card-meta"><span>{spec.printingTechnology}</span><span>{spec.finish}</span></div>
          <div className="spec-extra">{[spec.adhesiveType, spec.cuttingType, spec.colorRequirements].filter(Boolean).join(" · ") || "No additional finishing requirements"}</div>
          <small className="hash" title={spec.specHash}>SPEC · {spec.specHash.slice(0, 18)}…</small>
        </article>
      ))}</div> : <EmptyState title="No specifications saved" copy="Add a product specification to start building production pools." />}
    </>
    </LocalizedContent>
  );
}

function CreatePoolForm({
  productionSpecs,
  verifiedFactories,
  mutate,
}: {
  productionSpecs: ProductionSpec[];
  verifiedFactories: WorkspaceData["factories"];
  mutate: <T>(document: string, variables?: Record<string, unknown>) => Promise<T | undefined>;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [productionSpecId, setProductionSpecId] = useState(productionSpecs[0]?.id ?? "");
  const [factoryId, setFactoryId] = useState(verifiedFactories[0]?.id ?? "");
  const [targetQuantity, setTargetQuantity] = useState(1000);
  const [maxQuantity, setMaxQuantity] = useState(5000);
  const [deadline, setDeadline] = useState("");
  const [setupCost, setSetupCost] = useState(0);
  const [unitCost, setUnitCost] = useState("");
  const [marginRate, setMarginRate] = useState(10);
  const [validationError, setValidationError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const selectedSpec = productionSpecs.find((spec) => spec.id === productionSpecId);
  const selectedFactory = verifiedFactories.find((factory) => factory.id === factoryId);
  const localNow = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError("");
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      if (targetQuantity > maxQuantity) {
        setValidationError("Maximum quantity must be at least the target quantity.");
        return;
      }
      if (!deadline || new Date(deadline).getTime() <= Date.now()) {
        setValidationError("Choose a future deadline for this production pool.");
        return;
      }
      setStep(3);
    }
  }

  async function createPool(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSpec || !selectedFactory) {
      setValidationError("Select an available specification and verified factory before creating a pool.");
      return;
    }
    setSubmitting(true);
    setValidationError("");
    const input = {
      productionSpecId,
      factoryId,
      targetQuantity,
      maxQuantity,
      deadline: new Date(deadline).toISOString(),
      setupCost,
      pricingTiers: [{
        minQuantity: 1,
        maxQuantity,
        factoryUnitCost: Number(unitCost),
        marginRate: marginRate / 100,
      }],
    };
    try {
      const result = await mutate<{ createPoolBatch: { id: string } }>(
        `mutation($input: PoolBatchInput!) { createPoolBatch(input: $input) { id } }`,
        { input },
      );
      if (result?.createPoolBatch) {
        setStep(1);
        setProductionSpecId(productionSpecs[0]?.id ?? "");
        setFactoryId(verifiedFactories[0]?.id ?? "");
        setTargetQuantity(1000);
        setMaxQuantity(5000);
        setDeadline("");
        setSetupCost(0);
        setUnitCost("");
        setMarginRate(10);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!productionSpecs.length || !verifiedFactories.length) {
    return <EmptyState
      title={!productionSpecs.length ? "A specification is required" : "A verified factory is required"}
      copy={!productionSpecs.length
        ? "Create a production specification before building a pool."
        : "A verified manufacturing partner is needed before a pool can be created."}
    />;
  }

  return (
    <LocalizedContent>
    <div className="pool-creation">
      <div className="creation-stepper" aria-label={`Pool setup step ${step} of 3`}>
        {["Product & factory", "Volume & quote", "Review"].map((label, index) => (
          <div className={step === index + 1 ? "active" : step > index + 1 ? "complete" : ""} key={label}>
            <span>{String(index + 1).padStart(2, "0")}</span><small>{label}</small>
          </div>
        ))}
      </div>
      <form className="form-grid pool-creation-form" onSubmit={step === 3 ? createPool : advance}>
        {step === 1 && <>
          <Field label="Production specification">
            <select value={productionSpecId} onChange={(event) => setProductionSpecId(event.target.value)} required>
              {productionSpecs.map((spec) => <option key={spec.id} value={spec.id}>{humanize(spec.productType)} · {spec.material} · {spec.widthMm} × {spec.heightMm} mm</option>)}
            </select>
          </Field>
          <Field label="Verified factory">
            <select value={factoryId} onChange={(event) => setFactoryId(event.target.value)} required>
              {verifiedFactories.map((factory) => <option key={factory.id} value={factory.id}>{factory.name} · {factory.city || factory.countryCode}</option>)}
            </select>
          </Field>
          <div className="creation-context">
            <strong>One shared technical brief</strong>
            <span>The selected specification is shared by this pool. Brand-specific artwork and participant-level quantities are not part of the current service.</span>
          </div>
        </>}
        {step === 2 && <>
          <Field label="Target quantity">
            <input type="number" min={1} value={targetQuantity} onChange={(event) => setTargetQuantity(Number(event.target.value))} required />
          </Field>
          <Field label="Maximum capacity">
            <input type="number" min={targetQuantity} value={maxQuantity} onChange={(event) => setMaxQuantity(Number(event.target.value))} required />
          </Field>
          <Field label="Production deadline">
            <input type="datetime-local" min={localNow} value={deadline} onChange={(event) => setDeadline(event.target.value)} required />
          </Field>
          <Field label="Setup cost">
            <input type="number" min={0} step="0.001" value={setupCost} onChange={(event) => setSetupCost(Number(event.target.value))} />
          </Field>
          <Field label="Factory cost per unit">
            <input type="number" min="0.0001" step="0.0001" value={unitCost} onChange={(event) => setUnitCost(event.target.value)} required />
          </Field>
          <Field label="Margin (%)">
            <input type="number" min={0} step="0.01" value={marginRate} onChange={(event) => setMarginRate(Number(event.target.value))} required />
          </Field>
          <div className="creation-context">
            <strong>Quote inputs are not a final quote</strong>
            <span>The customer price tiers are calculated from the factory cost and margin. Confirm final commercial terms with the factory.</span>
          </div>
        </>}
        {step === 3 && selectedSpec && selectedFactory && <>
          <div className="pool-review-card">
            <p className="eyebrow">PRODUCTION BRIEF</p>
            <h3>{humanize(selectedSpec.productType)} · {selectedSpec.material}</h3>
            <p>{selectedSpec.widthMm} × {selectedSpec.heightMm} mm · {selectedSpec.printingTechnology} · {selectedSpec.finish}</p>
          </div>
          <div className="pool-review-card">
            <p className="eyebrow">FACTORY & VOLUME</p>
            <h3>{selectedFactory.name}</h3>
            <p>{formatNumber(targetQuantity)} target · {formatNumber(maxQuantity)} maximum</p>
            <p>Deadline {new Date(deadline).toLocaleString("ar-TN")}</p>
          </div>
          <div className="pool-review-card quote-review">
            <p className="eyebrow">QUOTE STRUCTURE</p>
            <dl><div><dt>Setup cost</dt><dd>{setupCost}</dd></div><div><dt>Factory cost / unit</dt><dd>{unitCost}</dd></div><div><dt>Margin</dt><dd>{marginRate}%</dd></div></dl>
          </div>
          <div className="creation-context unavailable-context">
            <strong>Artwork workflow is not available</strong>
            <span>This pool will be created from the selected shared specification only; artwork cannot be uploaded or approved here.</span>
          </div>
        </>}
        {validationError && <p className="form-error creation-error" role="alert">{validationError}</p>}
        <div className="form-actions pool-creation-actions">
          {step > 1 && <button className="button button-secondary" type="button" disabled={submitting} onClick={() => { setStep((current) => current === 3 ? 2 : 1); setValidationError(""); }}>Back</button>}
          <button className="button button-primary" type="submit" disabled={submitting}>
            {submitting ? "Creating pool…" : step === 3 ? "Create production pool" : "Continue"} <span aria-hidden="true">↗</span>
          </button>
        </div>
      </form>
    </div>
    </LocalizedContent>
  );
}

function PoolsPage({
  data,
  account,
  mutate,
}: {
  data: WorkspaceData;
  account: Account;
  mutate: <T>(document: string, variables?: Record<string, unknown>) => Promise<T | undefined>;
}) {
  const [search, setSearch] = useState("");
  const [productTypeFilter, setProductTypeFilter] = useState<"ALL" | ProductType>("ALL");
  const [materialFilter, setMaterialFilter] = useState("ALL");
  const [technologyFilter, setTechnologyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | PoolStatus>("ALL");
  const [selectedPool, setSelectedPool] = useState<PoolBatch | null>(null);

  const materials = useMemo(
    () => [...new Set(data.pools.map((pool) => pool.productionSpec.material))].sort(),
    [data.pools],
  );
  const productTypes = useMemo(
    () => [...new Set(data.pools.map((pool) => pool.productionSpec.productType))].sort(),
    [data.pools],
  );
  const technologies = useMemo(
    () => [...new Set(data.pools.map((pool) => pool.productionSpec.printingTechnology))].sort(),
    [data.pools],
  );
  const filteredPools = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return data.pools.filter((pool) => {
      const spec = pool.productionSpec;
      const searchable = [
        spec.productType,
        spec.material,
        `${spec.widthMm} ${spec.heightMm}`,
        `${spec.widthMm}x${spec.heightMm}`,
        spec.printingTechnology,
        pool.factory.name,
        pool.factory.city,
      ].filter(Boolean).join(" ").toLowerCase();
      return (!needle || searchable.includes(needle))
        && (productTypeFilter === "ALL" || spec.productType === productTypeFilter)
        && (materialFilter === "ALL" || spec.material === materialFilter)
        && (technologyFilter === "ALL" || spec.printingTechnology === technologyFilter)
        && (statusFilter === "ALL" || pool.status === statusFilter);
    });
  }, [data.pools, materialFilter, productTypeFilter, search, statusFilter, technologyFilter]);

  const canCreate = account.platformRole === "BUSINESS_USER" || account.platformRole === "ADMIN";
  const verifiedFactories = data.factories.filter((factory) => factory.verificationStatus === "VERIFIED");
  return (
    <LocalizedContent>
    <>
      <PageHeading eyebrow="SHARED PRODUCTION" title="Production pools" description="Coordinate demand around a shared production run and factory quote." />
      {canCreate && <Panel title="Create a production pool">
        <CreatePoolForm productionSpecs={data.productionSpecs} verifiedFactories={verifiedFactories} mutate={mutate} />
      </Panel>}
      <section className="pool-explorer">
        <div className="pool-explorer-heading">
          <div><p className="eyebrow">LIVE PIPELINE</p><h2>Discover production pools</h2><p>{filteredPools.length} of {data.pools.length} pools match your view</p></div>
          <span className="live-mark"><i /> LIVE DATA</span>
        </div>
        <div className="pool-filters">
          <label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search pools" placeholder="Search material, factory, size..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <label><span className="sr-only">Filter by product category</span><select aria-label="Filter by product category" value={productTypeFilter} onChange={(event) => setProductTypeFilter(event.target.value as "ALL" | ProductType)}><option value="ALL">All categories</option>{productTypes.map((productType) => <option key={productType} value={productType}>{humanize(productType)}</option>)}</select></label>
          <label><span className="sr-only">Filter by material</span><select aria-label="Filter by material" value={materialFilter} onChange={(event) => setMaterialFilter(event.target.value)}><option value="ALL">All materials</option>{materials.map((material) => <option key={material} value={material}>{material}</option>)}</select></label>
          <label><span className="sr-only">Filter by technology</span><select aria-label="Filter by technology" value={technologyFilter} onChange={(event) => setTechnologyFilter(event.target.value)}><option value="ALL">All technologies</option>{technologies.map((technology) => <option key={technology} value={technology}>{technology}</option>)}</select></label>
          <label><span className="sr-only">Filter by status</span><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "ALL" | PoolStatus)}><option value="ALL">All statuses</option>{[...new Set(data.pools.map((pool) => pool.status))].sort().map((status) => <option key={status} value={status}>{humanize(status)}</option>)}</select></label>
        </div>
        {filteredPools.length ? <div className="pool-grid pool-results">{filteredPools.map((pool) => (
        <PoolCard key={pool.id} pool={pool} onViewDetails={() => setSelectedPool(pool)}>
          {account.platformRole === "FACTORY_MANAGER" && pool.factoryApprovalStatus === "PENDING" && (
            <div className="pool-actions">
              <button className="button button-small button-primary" type="button" onClick={() => void mutate(`mutation($poolId: ID!, $approved: Boolean!) { approvePoolFactory(poolId: $poolId, approved: $approved) { id } }`, { poolId: pool.id, approved: true })}>Approve</button>
              <button className="button button-small button-secondary" type="button" onClick={() => void mutate(`mutation($poolId: ID!, $approved: Boolean!) { approvePoolFactory(poolId: $poolId, approved: $approved) { id } }`, { poolId: pool.id, approved: false })}>Decline</button>
            </div>
          )}
          {account.platformRole === "ADMIN" && (
            <AdminPoolControls pool={pool} mutate={mutate} />
          )}
        </PoolCard>
      ))}</div> : data.pools.length ? (
          <div className="empty-panel filter-empty"><span className="empty-icon">⌕</span><h3>No matching pools</h3><p>Try changing your search or filters to see more production runs.</p><button className="text-button" type="button" onClick={() => { setSearch(""); setProductTypeFilter("ALL"); setMaterialFilter("ALL"); setTechnologyFilter("ALL"); setStatusFilter("ALL"); }}>Clear all filters</button></div>
        ) : <EmptyState title="No pools yet" copy="Production pools will appear here when they are created." />}
      </section>
      {selectedPool && <PoolDetailsDialog pool={selectedPool} onClose={() => setSelectedPool(null)} />}
    </>
    </LocalizedContent>
  );
}

function AdminPoolControls({
  pool,
  mutate,
}: {
  pool: PoolBatch;
  mutate: <T>(document: string, variables?: Record<string, unknown>) => Promise<T | undefined>;
}) {
  const transitions: PoolStatus[] = pool.status === "READY_TO_LOCK"
    ? ["LOCKED", "CANCELLED"]
    : pool.status === "LOCKED"
      ? ["IN_PRODUCTION", "CANCELLED"]
      : pool.status === "IN_PRODUCTION"
        ? ["COMPLETED"]
        : pool.status === "OPEN"
          ? ["PENDING_FACTORY_APPROVAL", "CANCELLED", "EXPIRED"]
          : pool.status === "PENDING_FACTORY_APPROVAL"
            ? ["OPEN", "CANCELLED", "EXPIRED"]
            : [];
  async function setQuantity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity = Number(new FormData(event.currentTarget).get("quantity"));
    await mutate(`mutation($poolId: ID!, $quantity: Int!) { setPoolQuantity(poolId: $poolId, quantity: $quantity) { id } }`, { poolId: pool.id, quantity });
  }
  return (
    <LocalizedContent>
    <div className="admin-pool-tools">
      <form className="inline-form" onSubmit={setQuantity}>
        <input name="quantity" type="number" min={0} max={pool.maxQuantity} defaultValue={pool.currentQuantity} aria-label="Current pool quantity" />
        <button className="button button-small button-secondary" type="submit">Set quantity</button>
      </form>
      {transitions.length > 0 && <div className="inline-form">
        <select id={`status-${pool.id}`} defaultValue={transitions[0]} aria-label="Next pool status">{transitions.map((status) => <option key={status} value={status}>{humanize(status)}</option>)}</select>
        <button className="button button-small button-secondary" onClick={() => {
          const select = document.getElementById(`status-${pool.id}`) as HTMLSelectElement | null;
          if (select) void mutate(`mutation($poolId: ID!, $status: PoolStatus!) { transitionPool(poolId: $poolId, status: $status) { id } }`, { poolId: pool.id, status: select.value });
        }}>Advance</button>
      </div>}
    </div>
    </LocalizedContent>
  );
}

function PoolDetailsDialog({ pool, onClose }: { pool: PoolBatch; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tiers = [...pool.pricingTiers].sort((left, right) => left.minQuantity - right.minQuantity);
  const progress = pool.targetQuantity ? Math.min(100, Math.round(pool.currentQuantity / pool.targetQuantity * 100)) : 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [pool.id]);

  return (
    <LocalizedContent>
    <dialog
      className="pool-dialog"
      ref={dialogRef}
      aria-labelledby="pool-dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <div className="pool-dialog-content">
        <div className="pool-dialog-header">
          <div><p className="eyebrow">POOL SPECIFICATION</p><h2 id="pool-dialog-title">{humanize(pool.productionSpec.productType)} production</h2></div>
          <button className="dialog-close" type="button" onClick={onClose} aria-label="Close pool details">×</button>
        </div>
        <div className="pool-dialog-summary">
          <div><span className="pool-type">{pool.productionSpec.material}</span><p>{pool.productionSpec.widthMm} × {pool.productionSpec.heightMm} mm · {pool.productionSpec.finish}</p></div>
          <StatusPill value={pool.status} />
        </div>

        <section className="detail-volume">
          <div className="detail-volume-heading"><div><p className="eyebrow">COLLECTIVE QUANTITY</p><h3>{formatNumber(pool.currentQuantity)} <span>/ {formatNumber(pool.targetQuantity)} units</span></h3></div><strong>{progress}%</strong></div>
          <div className="progress-track" role="progressbar" aria-label="Pool target quantity progress" aria-valuemin={0} aria-valuemax={pool.targetQuantity || 1} aria-valuenow={Math.min(pool.currentQuantity, pool.targetQuantity)}><span style={{ width: `${progress}%` }} /></div>
          <p>Maximum capacity: {formatNumber(pool.maxQuantity)} units · Deadline: {new Date(pool.deadline).toLocaleDateString("ar-TN")}</p>
        </section>

        <div className="pool-detail-columns">
          <section className="detail-section">
            <p className="eyebrow">SHARED SPECIFICATION</p>
            <dl className="spec-detail-list">
              <div><dt>Material</dt><dd>{pool.productionSpec.material}</dd></div>
              <div><dt>Dimensions</dt><dd>{pool.productionSpec.widthMm} × {pool.productionSpec.heightMm} mm{pool.productionSpec.depthMm ? ` × ${pool.productionSpec.depthMm} mm` : ""}</dd></div>
              {pool.productionSpec.thicknessMm !== null && <div><dt>Thickness</dt><dd>{pool.productionSpec.thicknessMm} mm</dd></div>}
              <div><dt>Printing</dt><dd>{pool.productionSpec.printingTechnology}</dd></div>
              <div><dt>Finish</dt><dd>{pool.productionSpec.finish}</dd></div>
              {pool.productionSpec.adhesiveType && <div><dt>Adhesive</dt><dd>{pool.productionSpec.adhesiveType}</dd></div>}
              {pool.productionSpec.cuttingType && <div><dt>Cutting</dt><dd>{pool.productionSpec.cuttingType}</dd></div>}
              {pool.productionSpec.colorRequirements && <div><dt>Colors</dt><dd>{pool.productionSpec.colorRequirements}</dd></div>}
            </dl>
          </section>
          <section className="detail-section">
            <p className="eyebrow">PRODUCTION PARTNER</p>
            <div className="detail-factory"><span className="factory-mark" aria-hidden="true">▦</span><div><strong>{pool.factory.name}</strong><span>{[pool.factory.city, pool.factory.countryCode].filter(Boolean).join(", ")}</span></div></div>
            <div className="approval-row"><span>Factory verification</span><StatusPill value={pool.factory.verificationStatus} /></div>
            <div className="approval-row"><span>Pool approval</span><StatusPill value={pool.factoryApprovalStatus} /></div>
            <div className="approval-row"><span>Artwork approval</span><span className="feature-status">NOT AVAILABLE</span></div>
            <p className="detail-note">Participant breakdown and artwork review are not exposed by the current service.</p>
          </section>
        </div>

        <section className="detail-section pricing-section">
          <div className="dashboard-panel-heading"><div><p className="eyebrow">VOLUME PRICING</p><h3>Factory quote tiers</h3></div><span>{pool.currency} per unit</span></div>
          {tiers.length ? (
            <div className="pricing-table-wrap">
              <table className="pricing-table">
                <thead><tr><th>Quantity</th><th>Factory cost</th><th>Customer price</th></tr></thead>
                <tbody>{tiers.map((tier) => (
                  <tr className={pool.targetQuantity >= tier.minQuantity && (tier.maxQuantity === null || pool.targetQuantity <= tier.maxQuantity) ? "target-tier" : ""} key={`${tier.minQuantity}-${tier.maxQuantity ?? "plus"}`}>
                    <td>{formatNumber(tier.minQuantity)}–{tier.maxQuantity === null ? "∞" : formatNumber(tier.maxQuantity)}</td>
                    <td>{pool.currency} {tier.factoryUnitCost.toFixed(3)}</td>
                    <td><strong>{pool.currency} {tier.customerUnitPrice.toFixed(3)}</strong></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <p className="detail-note">No pricing tiers are available for this pool.</p>}
        </section>

        <div className="pool-dialog-footer">
          <p>Joining and order placement are not available in the current service.</p>
          <button className="button button-primary" type="button" disabled title="Order placement is not yet available">Join pool <span aria-hidden="true">↗</span></button>
        </div>
      </div>
    </dialog>
    </LocalizedContent>
  );
}

function AdminPage({
  data,
  mutate,
}: {
  data: WorkspaceData;
  mutate: <T>(document: string, variables?: Record<string, unknown>) => Promise<T | undefined>;
}) {
  const [activeSection, setActiveSection] = useState<"users" | "brands" | "factories" | "pools">("users");
  const [search, setSearch] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const [confirmation, setConfirmation] = useState<ConfirmationAction | null>(null);
  const summary = data.adminDashboard;
  const needle = search.trim().toLowerCase();
  const users = (data.users ?? []).filter((user) => `${user.fullName} ${user.email} ${user.platformRole} ${user.enabled ? "active" : "disabled"}`.toLowerCase().includes(needle));
  const brands = data.brands.filter((brand) => `${brand.name} ${brand.legalName ?? ""} ${brand.contactEmail} ${brand.city ?? ""} ${brand.status}`.toLowerCase().includes(needle));
  const factories = data.factories.filter((factory) => `${factory.name} ${factory.contactEmail} ${factory.city ?? ""} ${factory.verificationStatus}`.toLowerCase().includes(needle));
  const pools = data.pools.filter((pool) => `${pool.productionSpec.productType} ${pool.productionSpec.material} ${pool.factory.name} ${pool.status} ${pool.factoryApprovalStatus}`.toLowerCase().includes(needle));
  const counts = { users: users.length, brands: brands.length, factories: factories.length, pools: pools.length };
  const pageSize = 8;
  const total = counts[activeSection];
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const offset = pageIndex * pageSize;
  const visibleUsers = users.slice(offset, offset + pageSize);
  const visibleBrands = brands.slice(offset, offset + pageSize);
  const visibleFactories = factories.slice(offset, offset + pageSize);
  const visiblePools = pools.slice(offset, offset + pageSize);

  async function toggleUser(user: Account) {
    const result = await mutate<{ setUserEnabled: Account }>(
      `mutation($userId: ID!, $enabled: Boolean!) { setUserEnabled(userId: $userId, enabled: $enabled) { id } }`,
      { userId: user.id, enabled: !user.enabled },
    );
    return Boolean(result?.setUserEnabled);
  }
  async function verifyFactory(factoryId: string) {
    const result = await mutate<{ setFactoryVerification: { id: string } }>(
      `mutation($factoryId: ID!, $status: VerificationStatus!) { setFactoryVerification(factoryId: $factoryId, status: $status) { id } }`,
      { factoryId, status: "VERIFIED" },
    );
    return Boolean(result?.setFactoryVerification);
  }
  async function setBrandStatus(brandId: string, status: string) {
    const result = await mutate<{ setBrandStatus: { id: string } }>(
      `mutation($brandId: ID!, $status: BrandStatus!) { setBrandStatus(brandId: $brandId, status: $status) { id } }`,
      { brandId, status },
    );
    return Boolean(result?.setBrandStatus);
  }
  function showUserConfirmation(user: Account) {
    const nextEnabled = !user.enabled;
    setConfirmation({
      title: `${nextEnabled ? "Enable" : "Disable"} ${user.fullName}?`,
      description: nextEnabled
        ? "This account will be able to sign in to PackPool again."
        : "This account will no longer be able to sign in to PackPool.",
      confirmLabel: nextEnabled ? "Enable account" : "Disable account",
      danger: !nextEnabled,
      run: () => toggleUser(user),
    });
  }
  function showBrandConfirmation(brand: Brand) {
    const nextStatus = brand.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    setConfirmation({
      title: `${nextStatus === "ACTIVE" ? "Activate" : "Suspend"} ${brand.name}?`,
      description: nextStatus === "ACTIVE"
        ? "This brand will be marked active in the PackPool workspace."
        : "This brand will be suspended and shown as inactive.",
      confirmLabel: nextStatus === "ACTIVE" ? "Activate brand" : "Suspend brand",
      danger: nextStatus !== "ACTIVE",
      run: () => setBrandStatus(brand.id, nextStatus),
    });
  }
  function showFactoryConfirmation(factory: WorkspaceData["factories"][number]) {
    setConfirmation({
      title: `Verify ${factory.name}?`,
      description: "Confirm that this factory has completed the platform’s verification review.",
      confirmLabel: "Verify factory",
      run: () => verifyFactory(factory.id),
    });
  }

  return (
    <LocalizedContent>
    <>
      <PageHeading eyebrow="CONTROL CENTER" title="Administration" description="Review accounts, business profiles, factory verification, and production pools." />
      {summary && <div className="stat-grid admin-stats">
        <StatCard label="Accounts" value={summary.userCount} detail="Registered users" icon="01" tone="lime" />
        <StatCard label="Brands" value={summary.brandCount} detail="Business profiles" icon="02" tone="blue" />
        <StatCard label="Factories" value={summary.factoryCount} detail={`${summary.pendingFactories} pending verification`} icon="03" tone="sand" />
        <StatCard label="Production pools" value={summary.poolCount} detail="Across all statuses" icon="04" tone="muted" />
      </div>}
      <section className="admin-console">
        <div className="admin-toolbar">
          <div><p className="eyebrow">PLATFORM DIRECTORY</p><h2>Manage PackPool</h2></div>
          <label className="admin-search"><span aria-hidden="true">⌕</span><input aria-label="Search administration records" placeholder="Search records..." value={search} onChange={(event) => { setSearch(event.target.value); setPageIndex(0); }} /></label>
        </div>
        <div className="admin-tabs" role="tablist" aria-label="Administration sections">
          {([
            ["users", "Users"],
            ["brands", "Brands"],
            ["factories", "Factories"],
            ["pools", "Production pools"],
          ] as const).map(([section, label]) => (
            <button key={section} type="button" role="tab" aria-selected={activeSection === section} className={activeSection === section ? "selected" : ""} onClick={() => { setActiveSection(section); setPageIndex(0); }}>
              {label}<span>{counts[section]}</span>
            </button>
          ))}
        </div>
        <div className="admin-table-scroll" role="tabpanel">
          {activeSection === "users" && <table className="admin-table">
            <thead><tr><th>User</th><th>Role</th><th>Access</th><th>Action</th></tr></thead>
            <tbody>{visibleUsers.map((user) => <tr key={user.id}>
              <td><strong>{user.fullName}</strong><small>{user.email}</small></td><td>{humanize(user.platformRole)}</td><td><StatusPill value={user.enabled ? "ACTIVE" : "DISABLED"} /></td>
              <td><button className="button button-small button-secondary" type="button" disabled={user.platformRole === "ADMIN"} onClick={() => showUserConfirmation(user)}>{user.enabled ? "Disable" : "Enable"}</button></td>
            </tr>)}</tbody>
          </table>}
          {activeSection === "brands" && <table className="admin-table">
            <thead><tr><th>Brand</th><th>Contact</th><th>Members</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{visibleBrands.map((brand) => <tr key={brand.id}>
              <td><strong>{brand.name}</strong><small>{brand.legalName || brand.city || brand.countryCode}</small></td><td>{brand.contactEmail}</td><td>{brand.members.length}</td><td><StatusPill value={brand.status} /></td>
              <td><button className="button button-small button-secondary" type="button" onClick={() => showBrandConfirmation(brand)}>{brand.status === "ACTIVE" ? "Suspend" : "Activate"}</button></td>
            </tr>)}</tbody>
          </table>}
          {activeSection === "factories" && <table className="admin-table">
            <thead><tr><th>Factory</th><th>Location</th><th>Capabilities</th><th>Verification</th><th>Action</th></tr></thead>
            <tbody>{visibleFactories.map((factory) => <tr key={factory.id}>
              <td><strong>{factory.name}</strong><small>{factory.contactEmail}</small></td><td>{[factory.city, factory.countryCode].filter(Boolean).join(", ")}</td><td>{factory.capabilities.length}</td><td><StatusPill value={factory.verificationStatus} /></td>
              <td>{factory.verificationStatus !== "VERIFIED" && <button className="button button-small button-primary" type="button" onClick={() => showFactoryConfirmation(factory)}>Verify</button>}</td>
            </tr>)}</tbody>
          </table>}
          {activeSection === "pools" && <table className="admin-table admin-pools-table">
            <thead><tr><th>Pool</th><th>Factory</th><th>Quantity</th><th>Status</th><th>Pool controls</th></tr></thead>
            <tbody>{visiblePools.map((pool) => <tr key={pool.id}>
              <td><strong>{humanize(pool.productionSpec.productType)} · {pool.productionSpec.material}</strong><small>{pool.productionSpec.widthMm} × {pool.productionSpec.heightMm} mm</small></td>
              <td>{pool.factory.name}<small><StatusPill value={pool.factoryApprovalStatus} /></small></td>
              <td>{formatNumber(pool.currentQuantity)} / {formatNumber(pool.targetQuantity)}</td><td><StatusPill value={pool.status} /></td>
              <td><AdminPoolControls pool={pool} mutate={mutate} /></td>
            </tr>)}</tbody>
          </table>}
          {total === 0 && <EmptyState title={search ? "No records match" : `No ${activeSection} yet`} copy={search ? "Try a different search term." : "Records will appear here when they are available."} />}
        </div>
        {total > 0 && <div className="admin-pagination">
          <span>Showing {offset + 1}–{Math.min(offset + pageSize, total)} of {total}</span>
          <div><button className="button button-small button-secondary" type="button" disabled={pageIndex === 0} onClick={() => setPageIndex((index) => Math.max(0, index - 1))}>Previous</button><button className="button button-small button-secondary" type="button" disabled={pageIndex + 1 >= pageCount} onClick={() => setPageIndex((index) => Math.min(pageCount - 1, index + 1))}>Next</button></div>
        </div>}
      </section>
      {confirmation && <ConfirmationDialog action={confirmation} onClose={() => setConfirmation(null)} />}
    </>
    </LocalizedContent>
  );
}

function ConfirmationDialog({ action, onClose }: { action: ConfirmationAction; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  async function confirmAction() {
    setBusy(true);
    setError("");
    try {
      if (await action.run()) onClose();
      else setError("The action did not complete. Review the workspace message and try again.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The action could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <LocalizedContent>
    <dialog
      className="confirm-dialog"
      ref={dialogRef}
      aria-labelledby="confirm-dialog-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}
    >
      <div className="confirm-dialog-content">
        <span className="confirm-mark" aria-hidden="true">!</span>
        <p className="eyebrow">CONFIRM ADMIN ACTION</p>
        <h2 id="confirm-dialog-title">{action.title}</h2>
        <p className="confirm-description">{action.description}</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="confirm-actions">
          <button className="button button-secondary" type="button" disabled={busy} onClick={onClose}>Cancel</button>
          <button className={action.danger ? "button button-danger" : "button button-primary"} type="button" disabled={busy} onClick={() => void confirmAction()}>
            {busy ? "Working…" : action.confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
    </LocalizedContent>
  );
}

function PoolCard({
  pool,
  children,
  onViewDetails,
}: {
  pool: PoolBatch;
  children?: React.ReactNode;
  onViewDetails?: () => void;
}) {
  const tiers = [...pool.pricingTiers].sort((left, right) => left.minQuantity - right.minQuantity);
  const tier = tiers.find((item) => pool.targetQuantity >= item.minQuantity && (item.maxQuantity === null || pool.targetQuantity <= item.maxQuantity)) ?? tiers[0];
  const progress = pool.targetQuantity ? Math.min(100, Math.round(pool.currentQuantity / pool.targetQuantity * 100)) : 0;
  return (
    <LocalizedContent>
    <article className="pool-card">
      <div className="pool-card-top"><span className="pool-type">{humanize(pool.productionSpec.productType)}</span><StatusPill value={pool.status} /></div>
      <h3>{pool.productionSpec.material}</h3>
      <p className="muted">{pool.productionSpec.widthMm} × {pool.productionSpec.heightMm} mm · {pool.productionSpec.finish}</p>
      <div className="pool-factory"><div className="factory-mark" aria-hidden="true">▦</div><div><strong>{pool.factory.name}</strong><span>{pool.factory.city || pool.factory.countryCode}</span></div><span className={`factory-verification ${pool.factory.verificationStatus === "VERIFIED" ? "verified" : ""}`}>{humanize(pool.factory.verificationStatus)}</span></div>
      <div className="progress-label"><span>Target progress</span><strong>{formatNumber(pool.currentQuantity)} / {formatNumber(pool.targetQuantity)}</strong></div>
      <div className="progress-track" role="progressbar" aria-label="Pool target quantity progress" aria-valuemin={0} aria-valuemax={pool.targetQuantity || 1} aria-valuenow={Math.min(pool.currentQuantity, pool.targetQuantity)}><span style={{ width: `${progress}%` }} /></div>
      <div className="pool-card-bottom"><span>Target <strong>{formatNumber(pool.targetQuantity)}</strong></span><span>At target <strong>{tier ? `${pool.currency} ${tier.customerUnitPrice.toFixed(3)}` : "Not quoted"}</strong></span></div>
      <div className="deadline-line">Deadline {new Date(pool.deadline).toLocaleDateString("ar-TN")}</div>
      {onViewDetails && <button className="pool-details-button" type="button" onClick={onViewDetails}>View pool details <span aria-hidden="true">↗</span></button>}
      {children}
    </article>
    </LocalizedContent>
  );
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <LocalizedContent><div className="page-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div></LocalizedContent>;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <LocalizedContent><section className="panel"><div className="panel-heading"><h3>{title}</h3><span className="panel-accent" /></div>{children}</section></LocalizedContent>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <LocalizedContent><label className="field">{label}{children}</label></LocalizedContent>;
}

function StatCard({ label, value, detail, icon, tone }: { label: string; value: number | string; detail: string; icon: string; tone: string }) {
  return <LocalizedContent><article className={`stat-card stat-${tone}`}><div className={`stat-icon ${tone}`}>{icon}</div><span className="stat-label">{label}</span><strong className="stat-value">{typeof value === "number" ? formatNumber(value) : value}</strong><span className="stat-detail">{detail}</span></article></LocalizedContent>;
}

function StatusPill({ value }: { value: string }) {
  return <LocalizedContent><span className={`status-pill status-${value.toLowerCase().replaceAll("_", "-")}`}>{humanize(value)}</span></LocalizedContent>;
}

function EmptyState({ title, copy }: { title: string; copy: string }) {
  return <LocalizedContent><div className="empty-panel"><span className="empty-icon">◇</span><h3>{title}</h3><p>{copy}</p></div></LocalizedContent>;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("ar-TN").format(value);
}

function humanize(value: string) {
  const translated = translateText(value);
  return translated === value
    ? value.toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ")
    : translated;
}

function initials(value: string) {
  return value.split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase();
}

function optional(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  return text || null;
}

