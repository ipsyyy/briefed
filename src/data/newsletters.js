// Demo content for Briefed — real newsletters, trimmed to substance.
export const newsletters = [
  {
    id: "n1",
    source: "TLDR AI — June 22",
    body: `
Sakana Fugu is a multi-agent system that behaves like a single model. Fugu decides whether to handle requests directly or coordinate a team of expert models, managing model selection, delegation, verification, and synthesis. Users call one model and a coordinated system of experts does the work. Available today through a single OpenAI-compatible API.

Inception Labs' Mercury 2 is a reasoning language model that generates about 1,000 tokens per second. It uses diffusion, the same trick that turns static into a photo in image generators. The model is best for speed-sensitive, high-volume parts of workflows rather than the hardest frontier reasoning. API/cloud only.

Nobel laureate John Jumper is leaving DeepMind for Anthropic after nine years. Jumper, who co-led the AlphaFold team, won a Nobel Prize for predicting protein structures. His departure follows struggles at DeepMind in selling coding tools to businesses.

AI Pauses: Claude Fable 5 and Claude Mythos 5 were shut down via an imposition of export controls. The administration said it was due to a jailbreak of Fable, which turned out to be just saying "fix this code." Anthropic has been told to fix this "jailbreak," which is impossible. It has now been over a week since the pause in deployment.

From Prompting Agents to Loop Engineering: AI coding workflows are shifting from prompt engineering to loop engineering, where developers build systems that repeatedly prompt, evaluate, and re-prompt agents until a measurable goal is achieved.

Notes on the Industry Job Search: A large part of the job search journey involves managing the emotions that come with being on the market. It can be stressful navigating a huge decision space with incomplete information where small choices have an outsized impact.
`,
  },
  {
    id: "n2",
    source: "TLDR AI — June 23",
    body: `
SpaceX signed a deal worth up to $6.3 billion with Reflection AI for access to its supercomputer Project Colossus. This lets Reflection use Nvidia GB300s for training open-source AI models, reflecting a shift toward increased demand for compute. SpaceX aims to capitalize by offering its infrastructure to outside AI companies.

OpenAI launched an updated Codex Security plugin, GPT-5.5-Cyber (limited release), a Daybreak Cyber Partner Program, and an open-source security initiative called Patch the Planet. Daybreak is a defensive cyber stack for the AI era, promoted through a partner model rather than direct broad model access.

Alibaba's HappyHorse 1.1 AI video generation model rose to No. 2 in global rankings as OpenAI's Sora and ByteDance's Seedance fell away. It delivers production-ready video through an API built for enterprise software stacks, supporting text-to-video, image-to-video, and subject-to-video generation plus editing.

GLM-5.2 Raises the Bar for Open Models: TheZvi argued it represents a significant improvement over previous open models, positioning it as one of the strongest openly available models while still trailing the leading frontier systems.

Knowledge Agents: With Anthropic pulling its Mythos model, the author developed smaller agentic models called "knowledge agents" to match larger frontier models by injecting specific, relevant knowledge — performing well even with smaller models like Qwen 3.6 27B.

Loop Engineering Clearly Explained: Loop engineering shifts AI development from manually prompting agents to designing autonomous systems that decide what to work on, execute, verify, and improve. The hard problems are defining reliable stopping conditions, preventing context rot, and building verification mechanisms that can independently judge success.

Anthropic says Claude may want to see your ID: Anthropic may require identity verification in certain circumstances starting July 8, applying only to a small subset of flagged accounts, using Persona as its provider.
`,
  },
  {
    id: "n3",
    source: "TLDR Founders — June 19",
    body: `
The Mom-and-Pop SaaS era has arrived: Creating software used to require a small, specialized group concentrated in a handful of tech hubs, so only ideas large enough to justify the cost ever shipped. That complexity and cost is collapsing. Now domain experts of every kind can start solving problems they understand deeply, and there will likely be an explosion of products from unexpected places.

AI Coding Tools Are Quietly Re-Pricing Themselves: The AI cost crunch is hitting the tools. Microsoft is pulling its Experiences and Devices engineers off Claude Code by June 30 because token bills were running about $2,000 per engineer a month, moving them to flat-rate Copilot. GitHub flipped every Copilot plan to usage-based AI-credit billing on June 1.

The 37signals Guide to Making Decisions: Companies are made up of a group of people and a collection of decisions. This is a collection of general principles — frames, considerations, and shared practices to draw upon when making a decision.

How Stripe, Google, Canva, Cloudflare, and Higgsfield Are Actually Selling in 2026: Top companies increasingly use founder-led content, customer education, community building, and product visibility to drive demand before traditional sales engagement, creating trust and mindshare at scale rather than relying solely on outbound.

Why AI for GTM Hasn't Delivered: AI delivered the easy stuff — cold emails, account lists, call summaries — but none of that wins deals. What wins is still the boring upstream call of deciding which accounts to chase and why now. Most teams quietly let an AI vendor make that call, ending up with the same targeting as every competitor on the same tool.

Decisions and Dollars: The smarter models get, the less your software is worth alone, so every app company has to become a data company and a fintech company. The data half is judgment — the corrections users make that no benchmark captures. The survival rule is to let agents read but guard the writes.
`,
  },
  {
    id: "n4",
    source: "TLDR IT — June 5",
    body: `
Meta jumps after unveiling subscription AI agents for business: Meta shares gained after unveiling "subscription AI agents" aimed at business customers. Meta Business Agent is a potential new revenue stream beyond advertising, signaling Meta's push to monetize AI tools for enterprises.

Asana Launches AI "Chief of Staff": Asana launched Dash, an AI assistant that monitors work across Asana, email, calendars, and messaging apps to flag project risks and recommend next steps. Dash can coordinate Asana's AI teammates and trigger approved workflows, with user approval required before it makes changes.

DNS Is for People — Not for IT Infrastructure: DNS works well for public, human-facing services, but using it for internal IT infrastructure can reduce reliability and increase operational and security risk. It can become part of the critical path during incidents and introduces concerns like spoofing and an exfiltration vector through attacker-controlled domains.

Private Cloud Moves Back Into the AI Spotlight: Broadcom is positioning VMware Cloud Foundation as the private-cloud base for production AI workloads. The pitch: enterprises moving beyond pilots want better control over cost, data, compliance, security, and recovery than public cloud alone may offer.

Anthropic Bulks Up Its Enterprise Partner Program Amid IPO Plans: Anthropic is launching a "Services Track" and a "Partner Hub" to integrate Claude more deeply into enterprise workflows, formalizing a $100 million program as it positions toward an IPO.

Google Pushes Local AI Agents Onto Laptops: Google released tools that let developers run Gemma 4 12B agentic AI workflows locally on laptops, helping with privacy, latency, offline use, and cloud cost — though enterprises still need to solve endpoint security, sandboxing, and governance.
`,
  },
];