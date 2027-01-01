// A parallel, crawlable DOM (§22). Every experience beat is mirrored in real,
// semantic HTML behind the canvas so screen-readers, search engines and the
// no-WebGL path all get the full content. Visually hidden, not display:none —
// it must remain in the accessibility tree. The skip-link targets #content.

export default function ParallelDOM() {
  return (
    <main id="content" className="sr-only">
      <h1>Aakash Pahuja — Senior Associate Product Manager</h1>
      <p>I turn ambiguous programmes into shipped products.</p>
      <p>Anyone can vibe-code. Products people love are an obsession.</p>

      <section aria-label="Shipped apps">
        <h2>Apps I've shipped</h2>
        <ul>
          <li>
            <strong>MettleUp</strong> (<a href="https://mettleup.fit">mettleup.fit</a>) — a gym workout
            tracker that shows what you lifted in your previous workout beside every set and suggests the
            weight for this one. Gyms use it for check-ins, plans and trainer workouts.
          </li>
          <li>
            <strong>Dialed</strong> — moving watch faces for Wear OS (in testing). Choose one on your phone and tap to wear it.
          </li>
          <li>
            <strong>Spends</strong> — a remaining-salary tracker for credit-card users: Smart
            Cycle budgets by salary and each card's billing cycle, reads bank SMS on-device
            (~25 Indian banks), recurring on autopilot, encrypted Drive backup.
          </li>
          <li>
            <strong>Notification Digest</strong> — intercepts notifications, stores them
            privately on-device, and delivers clean digests at chosen times while keeping
            critical apps real-time.
          </li>
          <li>
            <strong>ColorCloset</strong> — turns your wardrobe colours into a swipeable deck of
            outfit pairings, tuned to skin tone and grounded in colour science.
          </li>
          <li>
            <strong>Pause</strong> — a minimal doom-scroll interrupter that shows a brief
            full-screen overlay after continuous time in a chosen app. No accounts, no analytics.
          </li>
        </ul>
      </section>

      <section aria-label="Product work">
        <h2>Product work</h2>
        <p>
          Enterprise intake &amp; governance portal (current) — product strategy for a single
          digital entry point managing the lifecycle of servicing communications; authored the
          Phase-1 MVP PRD and backlog; specified RBAC, audit trail, versioning, workflow and an
          embedded self-service mockup editor.
        </p>
        <p>
          Legacy platform migration (completed) — end-to-end discovery and migration of hundreds
          of legacy communication templates across 19 markets to a modern platform.
        </p>
        <p>
          Business Systems Analyst / UAT — 90+ projects, 500+ communications, 100% stakeholder
          satisfaction, and a bulk test-case process that lifted team throughput by half.
        </p>
      </section>

      <section aria-label="Beyond work">
        <h2>Beyond work</h2>
        <p>Fitness: lifted 2,691,645 kg since 2022 (tracked on MettleUp), more than a Moon rocket full of fuel.</p>
        <p>Guitar &amp; singing; gaming — Elden Ring, Black Myth: Wukong, God of War, Phantom Blade Zero.</p>
      </section>

      <nav aria-label="Links">
        <ul>
          <li><a href="https://www.linkedin.com/in/aakashpahuja/">LinkedIn — linkedin.com/in/aakashpahuja</a></li>
          <li><a href="https://instagram.com/aakashpahuja108">Instagram — aakashpahuja108</a></li>
          <li><a href="https://mettleup.fit/@aucksy">Lifting — mettleup.fit/@aucksy</a></li>
        </ul>
      </nav>
    </main>
  );
}
