import BrandLogo from "./BrandLogo";
import { LanguageSelector, LocalizedContent } from "./locales/ar-TN";

type LandingPageProps = {
  onStartPooling: (accountType?: "BUSINESS_USER" | "FACTORY_MANAGER") => void;
  onSignIn: () => void;
};

const contributions = [
  { brand: "Brand 01", quantity: "2,500 labels", tone: "lime" },
  { brand: "Brand 02", quantity: "2,000 labels", tone: "blue" },
  { brand: "Brand 03", quantity: "3,000 labels", tone: "sand" },
  { brand: "Brand 04", quantity: "2,500 labels", tone: "violet" },
];

const challenges = [
  {
    number: "01",
    title: "Minimums are hard to reach",
    copy: "Smaller businesses can be priced out before production even begins.",
  },
  {
    number: "02",
    title: "Every run starts from zero",
    copy: "Separate briefs and fragmented demand make coordination costly.",
  },
  {
    number: "03",
    title: "Capacity goes unused",
    copy: "Factories need predictable demand to plan their production lines well.",
  },
];

const steps = [
  {
    number: "01",
    title: "Align the specification",
    copy: "Define one shared product brief: material, dimensions, finish, and print.",
  },
  {
    number: "02",
    title: "Bring demand together",
    copy: "Compatible requirements can build toward a more efficient production volume.",
  },
  {
    number: "03",
    title: "Move into production",
    copy: "A factory reviews the pool, confirms the run, and prepares to produce.",
  },
];

const productFeatures = [
  { index: "01", title: "Specifications with structure", copy: "Keep material, dimensions, print, and finishing requirements in a reusable production brief." },
  { index: "02", title: "Factory-ready information", copy: "Review factory verification, listed capabilities, and the production partner attached to a pool." },
  { index: "03", title: "Volume and quote clarity", copy: "See current pooled quantity, target volume, capacity, and the pricing tiers returned for each run." },
  { index: "04", title: "A visible production path", copy: "Follow the pool through factory review and the lifecycle statuses available in PackPool." },
];

const frequentlyAskedQuestions = [
  {
    question: "What is a production pool?",
    answer: "A pool groups a production specification with a target volume, factory, deadline, and price tiers so demand can be coordinated around one manufacturing run.",
  },
  {
    question: "Do businesses share one product specification?",
    answer: "The current platform models one shared technical specification per pool. Separate artwork, brand contributions, and participant-level quantities are not yet tracked.",
  },
  {
    question: "Are displayed prices guaranteed?",
    answer: "Prices are the customer unit prices returned in the factory’s pool quote tiers. Final commercial terms should be confirmed with the factory before production.",
  },
  {
    question: "Can I place an order or submit artwork in PackPool?",
    answer: "Order placement, payments, artwork uploads, and artwork approvals are not available in the current service. PackPool shows these limitations clearly rather than treating them as completed workflows.",
  },
];

export default function LandingPage({ onStartPooling, onSignIn }: LandingPageProps) {
  return (
    <LocalizedContent>
    <div className="public-site">
      <header className="site-header">
        <a className="site-brand" href="#home" aria-label="PackPool home">
          <BrandLogo theme="light" />
        </a>
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#businesses">For businesses</a>
          <a href="#factories">For factories</a>
        </nav>
        <div className="site-actions">
          <LanguageSelector />
          <button className="site-signin" type="button" onClick={onSignIn}>Sign in</button>
          <button className="button button-primary site-cta" type="button" onClick={() => onStartPooling()}>
            Start pooling <span aria-hidden="true">↗</span>
          </button>
        </div>
      </header>

      <main>
        <section className="landing-hero" id="home">
          <div className="hero-copy">
            <p className="landing-eyebrow"><span /> COLLECTIVE MANUFACTURING</p>
            <h1>Better production<br />starts <em>together.</em></h1>
            <p className="hero-description">
              PackPool brings compatible packaging demand together, helping businesses reach
              production volumes that work better for everyone.
            </p>
            <div className="hero-actions">
              <button className="button button-primary hero-primary" type="button" onClick={() => onStartPooling()}>
                Start pooling <span aria-hidden="true">↗</span>
              </button>
              <a className="hero-secondary" href="#how-it-works">
                Explore how it works <span aria-hidden="true">↓</span>
              </a>
            </div>
            <div className="hero-assurances" aria-label="PackPool principles">
              <span><i aria-hidden="true" /> Shared specifications</span>
              <span><i aria-hidden="true" /> Volume-based pricing</span>
              <span><i aria-hidden="true" /> Verified factories</span>
            </div>
          </div>

          <figure className="pool-illustration" aria-labelledby="pool-illustration-caption">
            <div className="illustration-heading">
              <span className="illustration-kicker">A collective production model</span>
              <span className="illustration-live"><i /> EXAMPLE</span>
            </div>
            <div className="illustration-spec">
              <span className="spec-mark" aria-hidden="true">P</span>
              <div>
                <span>ONE SHARED SPECIFICATION</span>
                <strong>Paper label · 50 × 30 mm · Matte</strong>
              </div>
            </div>
            <div className="contribution-heading">
              <span>Compatible demand</span>
              <span>Illustrative quantities</span>
            </div>
            <div className="contribution-grid">
              {contributions.map((contribution) => (
                <div className="contribution-card" key={contribution.brand}>
                  <span className={`contribution-avatar ${contribution.tone}`} aria-hidden="true">
                    {contribution.brand.slice(-2)}
                  </span>
                  <span className="contribution-info">
                    <strong>{contribution.brand}</strong>
                    <small>{contribution.quantity}</small>
                  </span>
                  <span className="contribution-check" aria-hidden="true">+</span>
                </div>
              ))}
            </div>
            <div className="merge-indicator">
              <span className="merge-line" />
              <span className="merge-label">ONE COORDINATED RUN</span>
              <span className="merge-line" />
            </div>
            <div className="batch-output">
              <div className="batch-output-icon" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="batch-output-copy">
                <span>SHARED PRODUCTION BATCH</span>
                <strong>10,000 <small>labels</small></strong>
              </div>
              <span className="batch-arrow" aria-hidden="true">↗</span>
            </div>
            <figcaption id="pool-illustration-caption">
              Illustrative example only; quantities are not live orders or a production quote.
            </figcaption>
          </figure>
        </section>

        <section className="problem-section" aria-labelledby="problem-title">
          <div className="section-intro">
            <p className="landing-eyebrow light"><span /> WHY PACKPOOL</p>
            <h2 id="problem-title">Manufacturing works better<br />when demand works together.</h2>
            <p>Traditional production can leave good ideas waiting on volume, coordination, or capacity.</p>
          </div>
          <div className="challenge-list">
            {challenges.map((challenge) => (
              <article className="challenge-item" key={challenge.number}>
                <span>{challenge.number}</span>
                <div>
                  <h3>{challenge.title}</h3>
                  <p>{challenge.copy}</p>
                </div>
                <span className="challenge-arrow" aria-hidden="true">↗</span>
              </article>
            ))}
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="section-heading">
            <p className="landing-eyebrow"><span /> A SIMPLE WAY TO MAKE MORE</p>
            <h2>One clear brief.<br /><em>One stronger run.</em></h2>
            <p>PackPool gives brands and manufacturing partners a shared process to organize production.</p>
          </div>
          <div className="step-grid">
            {steps.map((step) => (
              <article className="step-item" key={step.number}>
                <span className="step-number">{step.number}</span>
                <span className="step-rule" />
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="spec-story-section" aria-labelledby="spec-story-title">
          <div className="spec-story-copy">
            <p className="landing-eyebrow"><span /> CONSISTENT BY DESIGN</p>
            <h2 id="spec-story-title">Different brands.<br />The same production standard.</h2>
            <p>
              Pooling is built around a shared specification. Each business keeps its own identity,
              while the factory works from one consistent production brief.
            </p>
            <a className="text-link" href="#how-it-works">See how it works <span aria-hidden="true">↗</span></a>
          </div>
          <div className="spec-story-visual" aria-label="Illustration of separate brands aligned to one specification">
            <div className="spec-brand-row">
              <span className="brand-swatch brand-swatch-one">NORTH<br />FIELD</span>
              <span className="brand-swatch brand-swatch-two">MORROW<br />GOODS</span>
              <span className="brand-swatch brand-swatch-three">FORM<br />STUDIO</span>
            </div>
            <div className="spec-link" aria-hidden="true"><span /><span /><span /></div>
            <div className="spec-sheet">
              <div className="spec-sheet-header">
                <span className="spec-sheet-dot" />
                <span>SHARED SPECIFICATION</span>
                <span className="spec-sheet-id">PP · 001</span>
              </div>
              <div className="spec-sheet-main">
                <div className="label-preview" aria-hidden="true"><span>PACK</span><i /></div>
                <div className="spec-values">
                  <strong>Product label</strong>
                  <span>Recycled paper · Matte finish</span>
                  <span>Standard dimensions · Shared run</span>
                </div>
              </div>
              <div className="spec-sheet-footer"><span>One technical brief</span><span>Multiple brand identities</span></div>
            </div>
            <p className="visual-disclaimer">Concept illustration. Brand names and specifications are examples.</p>
          </div>
        </section>

        <section className="volume-section" id="volume-pricing">
          <div className="volume-copy">
            <p className="landing-eyebrow light"><span /> VOLUME THAT WORKS HARDER</p>
            <h2>More collective volume.<br /><em>Better unit economics.</em></h2>
            <p>
              Production pools organize demand around real quantity breaks. The actual unit price
              depends on each pool's factory quote and pricing tiers.
            </p>
            <span className="volume-note">Conceptual pricing curve · not a live quote</span>
          </div>
          <div className="volume-chart">
            <div className="chart-heading">
              <div><span>HOW VOLUME CAN CHANGE THE PRICE</span><strong>Illustrative pricing curve</strong></div>
              <span className="chart-badge">CONCEPT</span>
            </div>
            <svg viewBox="0 0 520 230" role="img" aria-labelledby="volume-chart-title volume-chart-description">
              <title id="volume-chart-title">Illustrative volume-based pricing</title>
              <desc id="volume-chart-description">A conceptual curve showing unit price trending lower as pooled production volume increases.</desc>
              <path className="chart-grid-line" d="M52 48H494M52 99H494M52 150H494" />
              <path className="chart-axis" d="M52 25V184H494" />
              <path className="chart-area" d="M58 58C130 66 163 89 230 104S337 142 488 160V184H58Z" />
              <path className="chart-line" d="M58 58C130 66 163 89 230 104S337 142 488 160" />
              <circle className="chart-point" cx="58" cy="58" r="5" />
              <circle className="chart-point" cx="230" cy="104" r="5" />
              <circle className="chart-point" cx="488" cy="160" r="5" />
              <text className="chart-label" x="52" y="207">Smaller run</text>
              <text className="chart-label" x="414" y="207">Larger pooled run</text>
              <text className="chart-y-label" x="12" y="47">UNIT</text>
              <text className="chart-y-label" x="12" y="62">PRICE</text>
            </svg>
            <div className="chart-legend"><span><i /> Illustrative direction only</span><span>Real tiers are shown inside each pool</span></div>
          </div>
        </section>

        <section className="audience-benefits" aria-label="Benefits for PackPool participants">
          <article className="benefit-panel business-panel" id="businesses">
            <p className="landing-eyebrow"><span /> FOR BUSINESSES</p>
            <h2>Make your next run<br />more reachable.</h2>
            <p>Bring packaging needs into one clear brief and explore production pools built around shared specifications.</p>
            <ul>
              <li>Compare live pool quantities and price tiers</li>
              <li>Reuse structured product specifications</li>
              <li>Work with verified manufacturing partners</li>
            </ul>
            <button className="text-link" type="button" onClick={() => onStartPooling()}>Build your workspace <span aria-hidden="true">↗</span></button>
          </article>
          <article className="benefit-panel factory-panel" id="factories">
            <p className="landing-eyebrow"><span /> FOR FACTORIES</p>
            <h2>Turn aligned demand<br />into better-planned runs.</h2>
            <p>Present your capabilities, review production requests, and help coordinate runs around real demand.</p>
            <ul>
              <li>Describe your production capabilities</li>
              <li>Review pool specifications and volumes</li>
              <li>Manage factory approval and pool status</li>
            </ul>
            <button className="text-link" type="button" onClick={() => onStartPooling("FACTORY_MANAGER")}>Join as a factory <span aria-hidden="true">↗</span></button>
          </article>
        </section>

        <section className="product-features" aria-labelledby="product-features-title">
          <div className="product-features-heading">
            <p className="landing-eyebrow"><span /> BUILT FOR THE PRODUCTION DETAILS</p>
            <h2 id="product-features-title">Less ambiguity.<br /><em>More operational clarity.</em></h2>
            <p>PackPool brings the information already supported by the platform into one shared workflow.</p>
          </div>
          <div className="product-feature-grid">
            {productFeatures.map((feature) => (
              <article className="product-feature" key={feature.index}>
                <span>{feature.index}</span>
                <h3>{feature.title}</h3>
                <p>{feature.copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="pool-lifecycle-section" aria-labelledby="lifecycle-title">
          <div className="lifecycle-heading">
            <p className="landing-eyebrow"><span /> THE PRODUCTION POOL</p>
            <h2 id="lifecycle-title">A visible path from<br />interest to production.</h2>
          </div>
          <div className="lifecycle-track">
            {[
              ["01", "Open", "Demand is being gathered"],
              ["02", "Factory review", "The factory reviews the run"],
              ["03", "Ready to lock", "The pool meets its target"],
              ["04", "In production", "Manufacturing is underway"],
            ].map(([number, title, copy], index) => (
              <article className={`lifecycle-step ${index === 0 ? "current" : ""}`} key={number}>
                <span className="lifecycle-index">{number}</span>
                <span className="lifecycle-node" aria-hidden="true" />
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
          <p className="lifecycle-note">Pool stages shown here reflect the current PackPool workflow.</p>
        </section>

        <section className="faq-section" aria-labelledby="faq-title">
          <div className="faq-intro">
            <p className="landing-eyebrow"><span /> GOOD TO KNOW</p>
            <h2 id="faq-title">Clear answers<br />before the first run.</h2>
          </div>
          <div className="faq-list">
            {frequentlyAskedQuestions.map((item, index) => (
              <details className="faq-item" key={item.question} open={index === 0}>
                <summary>{item.question}<span aria-hidden="true">+</span></summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="final-cta">
          <div>
            <p className="landing-eyebrow light"><span /> MAKE PRODUCTION MORE COLLABORATIVE</p>
            <h2>Ready to make your<br />next run count?</h2>
          </div>
          <div className="final-cta-actions">
            <p>Bring your production plans into a shared workspace.</p>
            <button className="button button-lime" type="button" onClick={() => onStartPooling()}>
              Start pooling <span aria-hidden="true">↗</span>
            </button>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="site-brand footer-brand" href="#home" aria-label="PackPool home">
          <BrandLogo theme="light" />
        </a>
        <p>Collective manufacturing for a more connected production ecosystem.</p>
        <div className="footer-links">
          <a href="#how-it-works">How it works</a>
          <button type="button" onClick={onSignIn}>Sign in</button>
          <button type="button" onClick={() => onStartPooling()}>Create account</button>
        </div>
        <span className="footer-note">Packaging production, together.</span>
      </footer>
    </div>
    </LocalizedContent>
  );
}
