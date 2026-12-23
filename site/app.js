// Project index: search + filters, and a small help chat that answers by
// keyword matching (BM25) over this page and a few fixed answers. No network.
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---------- text helpers ----------
  const STOP = new Set("a an and are as at be by can do does for from has have how i in is it its me my of on or so that the this to was what when which why will with your about any there their them tell show find give want know".split(" "));
  const SYN = {
    k8s: "kubernetes", kube: "kubernetes", cluster: "kubernetes", gitops: "argocd", argo: "argocd",
    cpp: "c++", "c++": "cpp", golang: "go", ts: "typescript", js: "typescript",
    ai: "agent", llm: "agent", claude: "agent", ml: "agent", model: "agent", mcp: "agent",
    sre: "reliability", ops: "devops", ci: "pipeline", cd: "pipeline", pipelines: "pipeline",
    alert: "alerts", alerting: "alerts", monitor: "monitoring", observability: "monitoring", incident: "incidents",
    hack: "security", pentest: "security", oscp: "security", ctf: "security", cyber: "security",
    robot: "robotics", ros: "robotics", embedded: "c", game: "games", play: "games",
    email: "contact", mail: "contact", hire: "contact", hiring: "contact", reach: "contact", recruiter: "contact", job: "contact",
    cv: "resume", experience: "resume", internship: "resume", bot: "agent", trading: "tulip", trade: "tulip",
    language: "languages", stack: "skills", tech: "skills",
    startup: "lotus", business: "lotus", selfhost: "lotus", server: "lotus", homecloud: "lotus",
    school: "mcgill", degree: "mcgill", university: "mcgill", education: "mcgill",
    french: "languages", english: "languages", where: "montreal", location: "montreal",
  };
  const stem = (w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w);
  const tokens = (text) =>
    (text.toLowerCase().replace(/c\+\+/g, " cpp ").match(/[a-z0-9]+/g) || [])
      .filter((w) => !STOP.has(w))
      .map(stem);
  const expand = (toks) => {
    const out = new Set(toks);
    toks.forEach((t) => SYN[t] && out.add(stem(SYN[t])));
    return [...out];
  };

  // ---------- search + filters ----------
  const cards = $$(".content .grid > li");
  const sections = $$(".content section");
  const q = $("#q"), count = $("#count"), empty = $("#empty");
  const cardText = new Map(cards.map((c) => [c, new Set(expand(tokens(c.textContent)))]));
  const selected = () => ($("input[name=f]:checked") || {}).id?.slice(2) || "all";
  const AREAS = ["platform", "ai", "security", "systems", "apps"];

  function apply() {
    const terms = expand(tokens(q.value));
    const f = selected();
    let shown = 0;
    for (const c of cards) {
      const words = cardText.get(c);
      const prefix = (t) => words.has(t) || [...words].some((w) => w.startsWith(t));
      const okSearch = !terms.length || tokens(q.value).every((t) => prefix(t) || (SYN[t] && prefix(stem(SYN[t]))));
      const sec = c.closest("section").id;
      const okFilter = f === "all" || (AREAS.includes(f) ? sec === f : c.classList.contains(f));
      c.hidden = !(okSearch && okFilter);
      shown += !c.hidden;
    }
    for (const s of sections) s.hidden = !$$(".grid > li", s).some((c) => !c.hidden);
    count.textContent = `Showing ${shown} of ${cards.length} projects`;
    empty.hidden = shown > 0;
  }
  q.addEventListener("input", apply);
  $(".search").addEventListener("submit", (e) => e.preventDefault());
  $$("input[name=f]").forEach((r) => r.addEventListener("change", apply));
  if (matchMedia("(max-width: 900px)").matches) $(".sidebox").open = false;
  apply();

  // ---------- chat knowledge ----------
  const PORT = "https://portfolio.blacklotus89898.ca/";
  const link = (href, text) => `<a href="${href}">${text}</a>`;
  const FAQ = [
    { title: "About Steve", keys: "who you steve chen about bio background introduce yourself",
      html: `I'm Steve Chen, a site reliability engineer in Montreal. I work on production incidents at Intact and study software engineering with an AI minor at McGill. ${link(PORT, "Portfolio")}` },
    { title: "Contact", keys: "contact email linkedin hire talk reach message open roles available",
      html: `Email ${link("mailto:hello@blacklotus89898.ca", "hello@blacklotus89898.ca")} or use ${link("https://linkedin.com/in/steve-chen-b08308250", "LinkedIn")}. I'm interested in SRE, platform, DevOps and security work.` },
    { title: "Experience", keys: "resume experience work history jobs intact ericsson streamwise payfacto intern internship",
      html: `Now: SRE at Intact, triaging P1 and P2 incidents on OpenShift. Before: DevSecOps intern at Intact, developer intern at Ericsson and StreamWise. ${link(PORT + "#experience", "Full experience")}` },
    { title: "Skills", keys: "skills stack languages tools technologies go rust python java bash kubernetes helm terraform",
      html: `In code: Go, Rust, C++, Python, Java, Bash. Platform: Kubernetes (k3s, OpenShift), ArgoCD, Helm, Kustomize, Terraform, GitHub Actions, VictoriaMetrics and Grafana.` },
    { title: "The homelab", keys: "homelab home lab platform kubernetes projects services runs argocd setup infrastructure monitoring alerts observability grafana",
      html: `More than 20 services on a small k3s cluster at home, deployed by ArgoCD from a public repo, with alerts on my phone. ${link("https://github.com/Blacklotus89898/Homelab", "Homelab repo")}` },
    { title: "Lotus Home Cloud", keys: "lotus home cloud startup business own server self host services offer help contract teams",
      html: `Lotus Home Cloud helps people run their own cloud on hardware they own: plan, build, secure and hand over. Contract platform work for teams too. ${link("https://blacklotus89898.ca/", "blacklotus89898.ca")}` },
    { title: "Languages spoken", keys: "languages speak french english bilingual",
      html: `French and English.` },
    { title: "Location", keys: "location where based montreal city canada remote",
      html: `Montreal, Quebec.` },
    { title: "Education", keys: "education mcgill degree university study school graduate",
      html: `B.Eng. in Software Engineering with an AI minor at McGill University.` },
    { title: "Robotics", keys: "robotics robot mcgill rover team lead video",
      html: `At McGill Robotics I lead software development and built a low-latency video link for driving the robot remotely. See InHouseROS and ihrs-demo-robot below.` },
    { title: "This assistant", keys: "assistant chatbot chat this site page built",
      html: `I match your words against this page and a few fixed answers (BM25 keyword ranking). No AI service, nothing leaves your browser. ${link("https://github.com/Blacklotus89898/Portfolio", "Source")}` },
  ];
  const docs = [
    ...FAQ.map((f) => ({ title: f.title, html: f.html, text: `${f.title} ${f.title} ${f.keys} ${f.keys}` })),
    ...cards.map((c) => {
      const a = $("h3 a", c), p = $("p", c), tag = $(".tag", c);
      const t = a.textContent;
      return { title: t, card: c,
        html: `<b>${t}</b>: ${p.textContent} ${link(a.href, "Open on GitHub")}`,
        text: `${t} ${t} ${t} ${tag ? tag.textContent.repeat(2) : ""} ${p.textContent} ${c.closest("section").querySelector("h2").textContent}` };
    }),
  ];
  // BM25 index
  const K1 = 1.4, B = 0.7;
  docs.forEach((d) => { d.toks = tokens(d.text); d.tf = {}; d.toks.forEach((t) => (d.tf[t] = (d.tf[t] || 0) + 1)); });
  const avg = docs.reduce((s, d) => s + d.toks.length, 0) / docs.length;
  const df = {};
  docs.forEach((d) => Object.keys(d.tf).forEach((t) => (df[t] = (df[t] || 0) + 1)));
  const idf = (t) => Math.log(1 + (docs.length - (df[t] || 0) + 0.5) / ((df[t] || 0) + 0.5));
  function rank(query) {
    const terms = expand(tokens(query));
    return docs
      .map((d) => {
        let s = 0;
        for (const t of terms) {
          const f = d.tf[t] || 0;
          if (f) s += idf(t) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * d.toks.length / avg));
        }
        if (query.toLowerCase().includes(d.title.toLowerCase())) s += 3;
        return { d, s };
      })
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s);
  }

  // ---------- chat UI ----------
  const chat = $("#chat"), log = $("#chat-log"), input = $("#chat-in"), fab = $(".chat-fab");
  const SUGG = ["Who are you?", "How do I contact you?", "Kubernetes projects", "AI projects", "What is Lotus Home Cloud?"];
  const say = (html, who) => {
    const m = document.createElement("div");
    m.className = `msg ${who}`;
    if (who === "me") m.textContent = html; else m.innerHTML = html;
    log.append(m);
    log.scrollTop = log.scrollHeight;
  };
  function answer(text) {
    say(text, "me");
    const r = rank(text);
    if (!r.length || r[0].s < 1) {
      say(`I couldn't match that. Try a project name, a skill like "Go" or "Kubernetes", or email ${link("mailto:hello@blacklotus89898.ca", "hello@blacklotus89898.ca")}.`, "bot");
      return;
    }
    const top = r[0], rel = r.slice(1, 4).filter((x) => x.s >= top.s * 0.5);
    let html = top.d.html;
    if (rel.length) html += `<span class="rel">Related: ${rel.map((x) => `<button type="button" class="linkbtn" data-ask="${x.d.title}">${x.d.title}</button>`).join(", ")}</span>`;
    say(html, "bot");
    if (top.d.card) { top.d.card.classList.add("hit"); setTimeout(() => top.d.card.classList.remove("hit"), 2500); }
  }
  function open() {
    chat.hidden = false; fab.hidden = true; fab.setAttribute("aria-expanded", "true");
    if (!log.children.length) say("Hi! Ask about a project, a skill, my experience or how to reach me.", "bot");
    input.focus();
  }
  function close() { chat.hidden = true; fab.hidden = false; fab.setAttribute("aria-expanded", "false"); fab.focus(); }
  $("#chat-sugg").innerHTML = SUGG.map((s) => `<button type="button" data-ask="${s}">${s}</button>`).join("");
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-open-chat],[data-ask]");
    if (!t) return;
    if (t.hasAttribute("data-open-chat")) { open(); if (q.value) answer(q.value); }
    else answer(t.dataset.ask);
  });
  $(".chat-x").addEventListener("click", close);
  chat.addEventListener("keydown", (e) => e.key === "Escape" && close());
  $("#chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (v) { answer(v); input.value = ""; }
  });
})();
