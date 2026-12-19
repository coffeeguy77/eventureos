// Pro Thais Massage (thaimassagecanberra.com.au): the About page, the Contact page and a landing page for each
// treatment. Rewritten from the site's own pages. Prices are the ones on the site's price list; nothing here is
// new information about the business. Photos are the owner's own, shipped inside the site's design.
import type { JoomlaContentPack, JoomlaPage } from "./joomla-content";

const BOOK = "https://apps.kitomba.com/bookings/prothaismassage";
const PHONE = "(02) 6156 4755";
const TEL = "tel:0261564755";
const EMAIL = "prothaismassage@gmail.com";
const IMG = "/templates/prothais/images";
const MAP =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3255.112219986015!2d149.1425727!3d-35.328034699999996!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6b164cf3c09ea777%3A0x9778bdc8a1d391bd!2s10A%20Barker%20St%2C%20Griffith%20ACT%202603!5e0!3m2!1sen!2sau!4v1693196953245!5m2!1sen!2sau";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ps = (list: string[]) => list.map((p) => `<p>${esc(p)}</p>`).join("");
const img = (file: string, alt: string) => `<img src="${IMG}/${file}" alt="${esc(alt)}" loading="lazy">`;
const buttons = `<div class="acts"><a class="btn btn-plum" href="${BOOK}">Book Now</a><a class="btn btn-line" href="${TEL}">Call ${PHONE}</a></div>`;

type Photo = { file: string; alt: string; w?: number; h?: number };
const PHOTO: Record<string, Photo> = {
  single: { w: 640, h: 714, file: "photo-single.jpg", alt: "A treatment room at Pro Thais Massage with a massage table and a Thai silk runner" },
  twin: { w: 900, h: 1200, file: "photo-twin.jpg", alt: "A treatment room with two massage tables at Pro Thais Massage" },
  hall: { w: 640, h: 748, file: "photo-hall.jpg", alt: "The candle-lit hallway at Pro Thais Massage" },
  foot: { w: 520, h: 791, file: "photo-foot.jpg", alt: "Foot massage chairs under a gold Thai panel at Pro Thais Massage" },
  recep: { w: 640, h: 974, file: "photo-recep.jpg", alt: "The waiting area at Pro Thais Massage" },
};

type Service = {
  alias: string;
  title: string;
  h1: string;
  metadesc: string;
  lede: string;
  /** The treatment's picture: the same one its card has on the home page. */
  pic: Photo;
  /** 30, 60, 90 and 120 minutes, from the site's price list. Left out where the price list has no line for it. */
  prices?: [number, number, number, number];
  priceNote?: string;
  what: { h: string; ps: string[] };
  how: { h: string; ps: string[] };
  benefitsTitle: string;
  benefits: string[];
  know: { icon: string; h: string; p: string }[];
};

const SERVICES: Service[] = [
  {
    alias: "traditional-thai-massage-canberra",
    title: "Traditional Thai Massage Canberra",
    h1: "Traditional Thai Massage",
    metadesc: "Traditional Thai massage in Griffith, Canberra. Stretching and acupressure with no oil, and you stay fully clothed. From $58. Book online with Pro Thais Massage.",
    lede: "Stretching, pressure and rhythm, the way it has been practised in Thailand for more than 2,500 years. No oil, and you stay fully clothed.",
    pic: { file: "card-traditional-thai.jpg", alt: "A Thai herbal compress beside a brass bowl and a frangipani flower" },
    prices: [58, 95, 132, 158],
    what: {
      h: "A practice older than Canberra",
      ps: [
        "Thai massage was developed by Buddhist monks more than two and a half thousand years ago. It works along the body's energy points with pressing and stretching instead of the gliding strokes of an oil massage.",
        "It has been called lazy person's yoga: your therapist moves your limbs through the stretches, so you get the benefit without making the effort yourself.",
      ],
    },
    how: {
      h: "What a session is like",
      ps: [
        "Thai massage can be vigorous. Your therapist uses their body weight to press and stretch, and may crouch over you or even stand on you to place your limbs into different positions.",
        "Toes are pulled and knuckles may be cracked along the way. It is one small part of a session that is rhythmic and deeply relaxing as a whole.",
      ],
    },
    benefitsTitle: "Why people choose Thai massage",
    benefits: [
      "Relief from muscular aches and pains",
      "Help with chronic back and shoulder pain",
      "Easing of tension headaches",
      "Release of physical and emotional tension",
      "More relaxed, flexible muscles",
      "Better circulation and lymphatic flow",
    ],
    know: [
      { icon: "shirt", h: "Stay dressed", p: "There is no need to remove your clothing. Wear something loose that you feel comfortable in." },
      { icon: "drop", h: "No oil", p: "Traditional Thai massage uses no lotions or oils, so there is nothing to wash off afterwards." },
      { icon: "heart", h: "Your first visit", p: "A first Thai massage can feel a little unusual. Most people leave feeling looser, calmer and more energetic." },
    ],
  },
  {
    alias: "remedial-massage-canberra",
    title: "Remedial Massage Canberra",
    h1: "Remedial Massage",
    metadesc: "Remedial massage in Griffith, Canberra, with health fund rebates available. From $72. Book online with Pro Thais Massage.",
    lede: "Focused work on tight, sore and tired muscles, done in a calm, steady rhythm. Health fund rebates are available.",
    pic: { file: "card-remedial.jpg", alt: "A massage table in a warmly lit treatment room" },
    prices: [72, 110, 147, 185],
    priceNote: "Health fund rebates are available for remedial massage. Ask us which funds take part when you book.",
    what: {
      h: "Treatment for muscles that need attention",
      ps: [
        "Remedial massage stretches and presses the body's energy points to reduce muscle stress and tension. It draws on a therapy developed by Thai Buddhist monks about 2,500 years ago.",
        "Back pain is one of the most common reasons people book. Tight, cramped muscles are worked until they relax and move freely again.",
      ],
    },
    how: {
      h: "How it is done",
      ps: [
        "Your therapist works smoothly over the areas that need it. A lubricant can be used to reduce friction, and your body may be placed into yoga-like positions during the session.",
        "The pressure can be firm at certain points. Afterwards the body feels thoroughly relaxed.",
      ],
    },
    benefitsTitle: "What remedial massage helps with",
    benefits: [
      "Back pain",
      "Muscle pain and fatigue",
      "Physical and emotional tension",
      "Tight, cramped muscles",
      "Flexibility and ease of movement",
      "Mood and energy",
    ],
    know: [
      { icon: "card", h: "Health fund rebates", p: "Rebates are available for remedial massage. Ask us about participating funds." },
      { icon: "shirt", h: "What to wear", p: "Loose, comfortable clothing works best. You do not have to undress." },
      { icon: "gauge", h: "Pressure", p: "Tell your therapist how the pressure feels at any time and they will adjust it." },
    ],
  },
  {
    alias: "aromatherapy-massage-canberra",
    title: "Aromatherapy Massage Canberra",
    h1: "Aromatherapy Massage",
    metadesc: "Thai-style aromatherapy massage in Griffith, Canberra, using organic essential oils. From $68. Book online with Pro Thais Massage.",
    lede: "A gentle, Thai-style massage with organic essential oils, for when your body and mind both need to slow down.",
    pic: { file: "card-aromatherapy.jpg", alt: "A candle holder, two bottles of massage oil and an orchid" },
    prices: [68, 100, 140, 180],
    what: {
      h: "Oils, pressure and quiet",
      ps: [
        "Stress builds up whether you notice it or not, and it shows up emotionally, mentally and physically. Aromatherapy massage relaxes and balances the body using essential oils with applied pressure.",
        "Our therapists use organic oils and work on the body's energy points to ease muscle stress and tension.",
      ],
    },
    how: {
      h: "What it feels like",
      ps: [
        "This is not a vigorous massage. It is carried out in a relaxing, almost hypnotic rhythm, and your therapist may move you through gentle yoga-like positions along the way.",
        "The massage is done on a massage table or a cushioned floor mat, depending on what suits you. How firm it is depends on your age, size and what you ask for.",
      ],
    },
    benefitsTitle: "Benefits of aromatherapy massage",
    benefits: [
      "Eases emotional and physical tension",
      "Relief from muscular aches and pains",
      "Improved circulation",
      "Stimulates the lymphatic system",
      "Better flexibility and posture",
      "Relaxed, released muscles",
    ],
    know: [
      { icon: "shirt", h: "What to wear", p: "Come in loose, comfortable clothing. Oil is used, so you may need to remove your top." },
      { icon: "shield", h: "No need to fully undress", p: "You do not have to undress completely for an aromatherapy massage." },
      { icon: "bed", h: "Table or mat", p: "We can work on a massage table or a cushioned floor mat. Tell us which you prefer." },
    ],
  },
  {
    alias: "deep-tissue-massage-canberra",
    title: "Deep Tissue Massage Canberra",
    h1: "Deep Tissue Massage",
    metadesc: "Deep tissue Thai massage in Griffith, Canberra, for knots, tight muscles and stiffness. From $72. Book online with Pro Thais Massage.",
    lede: "Slow, firm work on the deeper layers of muscle, combined with Thai stretching, for knots and tightness that will not shift.",
    pic: { file: "card-deep-tissue.jpg", alt: "Hot massage stones stacked beside a rolled towel" },
    prices: [72, 110, 147, 185],
    what: {
      h: "Getting to the deeper layers",
      ps: [
        "Deep tissue Thai massage focuses on realigning the deep layers of muscle. Acupressure and shiatsu techniques may be added to the session.",
        "Blockages can come from knots, injuries and muscles tightened by stress. The aim is to loosen the joints and stretch the muscles, ligaments and tissue so the body moves freely again.",
      ],
    },
    how: {
      h: "How a session works",
      ps: [
        "Your therapist guides you through fluid, yoga-like movements. The joints around the knees, neck, hips and legs are stretched, and acupressure points are worked to release tight spots.",
        "Shiatsu adds gentle rocking movements that help you relax into the session. How you feel afterwards depends on your physical condition and how relaxed you are going in.",
      ],
    },
    benefitsTitle: "Why people book deep tissue",
    benefits: [
      "Knots and tight muscles",
      "Stiff joints",
      "Tension from stress or injury",
      "Mobility and flexibility",
      "Energy and a clearer head",
      "Time set aside for yourself",
    ],
    know: [
      { icon: "gauge", h: "Firm, not forced", p: "Deep tissue work is firm. Tell your therapist how it feels and they will adjust the pressure." },
      { icon: "heart", h: "Come with an open mind", p: "The more relaxed you are, the more your body gets from the session." },
      { icon: "calendar", h: "Make it regular", p: "It is easy to put work and family first. A regular massage is a simple way to look after yourself too." },
    ],
  },
  {
    alias: "foot-reflexology-massage-canberra",
    title: "Foot Reflexology Massage Canberra",
    h1: "Foot Reflexology",
    metadesc: "Foot reflexology massage in Griffith, Canberra, using techniques practised in Thailand for centuries. From $58. Book online with Pro Thais Massage.",
    lede: "Your feet carry you from dawn until dusk. Sit back in our foot massage chairs and let them be looked after for a change.",
    pic: { file: "card-foot-reflexology.jpg", alt: "A wooden bowl of water with floating flowers, beside rolled towels" },
    prices: [58, 95, 132, 158],
    what: {
      h: "Small area, whole-body effect",
      ps: [
        "It is easy to forget how much work our feet do. A little massage goes a long way towards keeping them healthy.",
        "Our reflexology techniques have been used in Thailand for centuries. In reflexology the feet are connected to every part of the body, so working on the feet is used to ease aches elsewhere.",
      ],
    },
    how: {
      h: "A proper break",
      ps: [
        "Most of us juggle work, children and finances, and it adds up. Within the first few moments of a foot massage you will find yourself starting to relax.",
        "Even 30 minutes is enough to release tension, and many people leave feeling more energetic and positive.",
      ],
    },
    benefitsTitle: "What reflexology is used for",
    benefits: [
      "Tired, aching feet",
      "Circulation, especially if you sit all day",
      "Headaches and general aches",
      "Stress and tension",
      "Low energy",
      "A calm half hour to yourself",
    ],
    know: [
      { icon: "clock", h: "Short on time?", p: "Sessions start at 30 minutes." },
      { icon: "hand", h: "Experienced hands", p: "We have been providing foot massage in Canberra for years and know what works." },
      { icon: "phone", h: "Questions", p: `Call us on ${PHONE} and we will help you choose the right session.` },
    ],
  },
  {
    alias: "full-body-massage-canberra",
    title: "Full Body Massage Canberra",
    h1: "Full Body Massage",
    metadesc: "Full body massage in Griffith, Canberra, using hot organic oils and traditional Thai techniques. Book online with Pro Thais Massage.",
    lede: "Head to toe, with hot organic oils and traditional Thai techniques. An hour that leaves you relaxed and alert, not just rested.",
    pic: { file: "signature.jpg", alt: "Coconut, hot stones and orchids" },
    what: {
      h: "For when you are run down",
      ps: [
        "Tired, tense, overworked, worn out. Many people get so used to carrying stress that they stop noticing it, until it turns up as headaches, stiff shoulders and fatigue.",
        "A full body massage is time out for yourself. An hour in front of the television can leave you as tired as when you sat down. An hour of massage leaves you in a state best described as relaxed alertness.",
      ],
    },
    how: {
      h: "What it involves",
      ps: [
        "A full body massage generally covers your head, neck, shoulders, back, arms, hands, legs and feet, with extra attention where you are holding the most tension.",
        "Your therapist talks with you before starting so the session suits what you need. Our therapists are trained in traditional methods that combine acupressure and stretching.",
      ],
    },
    benefitsTitle: "Benefits of a full body massage",
    benefits: [
      "Relaxes tense muscles",
      "Improves circulation",
      "Eases headaches and stiff shoulders",
      "Relieves stress and negative feelings",
      "Helps with fatigue",
      "Time that is only for you",
    ],
    know: [
      { icon: "clock", h: "Allow enough time", p: "Most people get the most from a 60 or 90 minute booking." },
      { icon: "shield", h: "Your comfort comes first", p: "It is traditional to undress, but you are welcome to stay partly clothed. You are draped with a sheet throughout." },
      { icon: "chat", h: "Tell us what you need", p: "Point out sore or tight areas before we start and we will spend more time there." },
    ],
  },
  {
    alias: "sports-massage-canberra",
    title: "Sports Massage Canberra",
    h1: "Sports Massage",
    metadesc: "Sports massage in Griffith, Canberra, for training, recovery and overused muscles. Book online with Pro Thais Massage.",
    lede: "For weekend joggers, gym goers, serious athletes and anyone stuck at a desk. Targeted work on the muscles you use the most.",
    pic: { file: "card-sports.jpg", alt: "A massage table with orchids in a treatment room" },
    what: {
      h: "Built around how you move",
      ps: [
        "Sports massage concentrates on the parts of the body that are stressed and overused through repetitive movement. What that means depends on your sport, your job and any injuries or niggles you have.",
        "Tense shoulders from sitting, tight calves from running or a sprain that is still bothering you are all good reasons to book.",
      ],
    },
    how: {
      h: "Assessment first, then treatment",
      ps: [
        "Unlike a full body massage, your therapist focuses on specific areas. They begin by checking your flexibility, posture, symmetry and how your joints and muscles move.",
        "Treatment combines stretching with techniques such as myofascial release, trigger point work and soft tissue release. Your therapist works to your pain threshold and asks you to breathe through any discomfort.",
      ],
    },
    benefitsTitle: "When sports massage helps",
    benefits: [
      "Before an event, to warm up the muscles you will use",
      "After activity, to help muscles settle",
      "During training, to support performance",
      "Recovering from an injury or sprain",
      "Tight shoulders, calves and hips",
      "Regaining flexibility and range of motion",
    ],
    know: [
      { icon: "gauge", h: "Expect some soreness", p: "You may feel slightly sore at first, and the benefits last well beyond that." },
      { icon: "clock", h: "Timing", p: "Pre-event massage works best about 30 minutes before. Post-event massage is usually done around two hours after." },
      { icon: "desk", h: "Not only for athletes", p: "If you sit at a desk all day, the same techniques apply." },
    ],
  },
];

const SERVICE_PATH: Record<string, string> = {
  "traditional-thai-massage-canberra": "/services/thai-massage-canberra",
  "remedial-massage-canberra": "/services/remedial-massage-canberra",
  "aromatherapy-massage-canberra": "/services/aromatherapy-massage-canberra",
  "deep-tissue-massage-canberra": "/services/deep-tissue-massage",
  "foot-reflexology-massage-canberra": "/services/foot-reflexology-massage-canberra",
  "full-body-massage-canberra": "/services/full-body-massage-canberra",
  "sports-massage-canberra": "/services/sports-massage-canberra",
};

const treatmentNav = (heading: string, skip = "") =>
  `<section class="pl-nav"><div class="hd"><h2>${esc(heading)}</h2><a href="/thai-massage-price-list">Full price list</a></div><ul>${SERVICES.filter((x) => x.alias !== skip)
    .map(
      (x) =>
        `<li><a href="${SERVICE_PATH[x.alias]}"><img src="${IMG}/${x.pic.file}" alt="" loading="lazy"><span class="t">${esc(x.h1)}</span><span class="f">${
          x.prices ? `From $${x.prices[0]}` : "See price list"
        }</span></a></li>`,
    )
    .join("")}</ul></section>`;

// The site's own price list, with each line linked to its treatment page where there is one.
const PRICE_ROWS: { name: string; note?: string; href?: string; p: (number | null)[] }[] = [
  { name: "Thai traditional massage", href: SERVICE_PATH["traditional-thai-massage-canberra"], p: [58, 95, 132, 158] },
  { name: "Foot reflexology massage", href: SERVICE_PATH["foot-reflexology-massage-canberra"], p: [58, 95, 132, 158] },
  { name: "Aromatherapy massage", href: SERVICE_PATH["aromatherapy-massage-canberra"], p: [68, 100, 140, 180] },
  { name: "Royal Thai massage", p: [null, 99, 138, 175] },
  { name: "Remedial massage", note: "Health fund rebate available", href: SERVICE_PATH["remedial-massage-canberra"], p: [72, 110, 147, 185] },
  { name: "Deep tissue massage", href: SERVICE_PATH["deep-tissue-massage-canberra"], p: [72, 110, 147, 185] },
  { name: "Pro Thais signature massage", note: "Hot coconut oil and hot stones", p: [83, 120, 157, 189] },
  { name: "Back, neck, shoulder and head massage", p: [72, 110, 147, 185] },
];
const PACKS = [
  { name: "Pro Thais Sabai", price: 120, what: "Pro Thais signature massage, 30 minutes, plus foot massage, 30 minutes." },
  { name: "Pro Thais Sabai Dee", price: 168, what: "Pro Thais signature massage, 60 minutes, plus foot massage, 30 minutes." },
  { name: "Pro Thais Sabai AA-Rom", price: 195, what: "Pro Thais signature massage, 60 minutes, plus foot massage, 60 minutes." },
];

// A price card with a tab for every massage type on the price list (no script: radio buttons and labels).
const priceTabs = (id: string) => {
  const short = ["Thai", "Foot", "Aromatherapy", "Royal Thai", "Remedial", "Deep tissue", "Signature", "Back and neck"];
  const mins = [30, 60, 90, 120];
  return `<div class="pl-price pl-tabs"><h2>Prices</h2>${PRICE_ROWS.map((_, i) => `<input type="radio" name="${id}" id="${id}-${i}"${i === 0 ? " checked" : ""}>`).join("")}<div class="tabs">${PRICE_ROWS.map(
    (_, i) => `<label for="${id}-${i}">${short[i]}</label>`,
  ).join("")}</div><div class="panels">${PRICE_ROWS.map(
    (r) =>
      `<div><p class="sub">${esc(r.name)}${r.note ? ` (${esc(r.note.toLowerCase())})` : ""}</p><ul>${r.p
        .map((v, i) => (v === null ? "" : `<li><span>${mins[i]} minutes</span><b>$${v}</b></li>`))
        .join("")}</ul></div>`,
  ).join("")}</div><a class="btn btn-gold" href="${BOOK}">Book Now</a><a class="tel" href="${TEL}">or call ${PHONE}</a></div>`;
};

// The large version of each treatment picture, for the banner at the top of its page.
const BANNER: Record<string, string> = {
  "card-traditional-thai.jpg": "hero-traditional-thai.jpg",
  "card-remedial.jpg": "hero-remedial.jpg",
  "card-aromatherapy.jpg": "hero-aromatherapy.jpg",
  "card-deep-tissue.jpg": "hero-deep-tissue.jpg",
  "card-foot-reflexology.jpg": "hero-foot-reflexology.jpg",
  "card-sports.jpg": "hero-sports.jpg",
};

const SITE = "https://www.thaimassagecanberra.com.au";
const ld = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
const FIRST_VISIT: [string, string][] = [
  ["What happens during a Thai massage?", "Your therapist uses their hands, knees, legs and feet to move you through a series of yoga-like stretches, with acupressure, joint mobilisation and deep muscle compression. The movements are rhythmic and surprisingly relaxing."],
  ["Do I need to undress?", "Not for a traditional Thai massage. You can stay fully clothed, and most of the work is done on a padded mat."],
  ["Is Thai massage painful?", "Pressure on sore, tender muscles can hurt. A qualified therapist adjusts the stretching and pressure to suit what you are comfortable with."],
];

function servicePage(s: Service): JoomlaPage {
  const mins = [30, 60, 90, 120];
  const price = s.prices
    ? `<div class="pl-price"><h2>Prices</h2><ul>${s.prices.map((p, i) => `<li><span>${mins[i]} minutes</span><b>$${p}</b></li>`).join("")}</ul>${
        s.priceNote ? `<p class="note">${esc(s.priceNote)}</p>` : ""
      }<a class="btn btn-gold" href="${BOOK}">Book Now</a><a class="tel" href="${TEL}">or call ${PHONE}</a></div>`
    : priceTabs("pt-price");

  const html = [
    `<div class="pt-landing">`,
    `<section class="pl-lead svc" style="--bg:url(${IMG}/${BANNER[s.pic.file] ?? s.pic.file})"><p class="kicker"><a href="/services">Services</a></p><h1>${esc(s.h1)}</h1><p class="lede">${esc(s.lede)}</p>${buttons}</section>`,
    `<section class="pl-main"><div class="txt"><h2>${esc(s.what.h)}</h2>${ps(s.what.ps)}<h2>${esc(s.how.h)}</h2>${ps(s.how.ps)}<div class="ticks"><h2>${esc(s.benefitsTitle)}</h2><ul>${s.benefits
      .map((b) => `<li>${esc(b)}</li>`)
      .join("")}</ul></div></div><div class="aside">${price}</div></section>`,
    `<section class="pl-notes"><h2>Good to know</h2><ul>${s.know.map((k) => `<li><h3>${esc(k.h)}</h3><p>${esc(k.p)}</p></li>`).join("")}</ul></section>`,
    treatmentNav("Other treatments", s.alias),
    `</div>`,
    ld({
      "@context": "https://schema.org",
      "@type": "Service",
      name: s.h1,
      serviceType: s.h1,
      description: s.lede,
      url: SITE + SERVICE_PATH[s.alias],
      areaServed: { "@type": "City", name: "Canberra" },
      provider: { "@id": `${SITE}/#business` },
      ...(s.prices
        ? { offers: s.prices.map((p, i) => ({ "@type": "Offer", name: `${[30, 60, 90, 120][i]} minutes`, price: p, priceCurrency: "AUD", url: BOOK })) }
        : {}),
    }),
  ].join("");

  return { alias: s.alias, title: s.title, page_title: `${s.title} | Pro Thais Massage`, parent: "services", metadesc: s.metadesc, html };
}

const priceList: JoomlaPage = {
  alias: "pro-thais-thai-massage-price-list",
  title: "Pro Thais Thai Massage Price List",
  page_title: "Thai Massage Price List | Pro Thais Massage Canberra",
  parent: "",
  metadesc: "Prices for every treatment at Pro Thais Massage in Griffith, Canberra: Thai, remedial, deep tissue, aromatherapy, foot reflexology and signature packages.",
  html: [
    `<div class="pt-landing pt-prices">`,
    `<section class="pl-hero"><div class="copy"><h1>Price list</h1><p class="lede">Every treatment and what it costs, from 30 minutes to two hours. Health fund rebates are available on remedial massage.</p>${buttons}</div><div class="shot"><img src="${IMG}/signature.jpg" alt="Hot stones, coconut and orchids used in the Pro Thais signature massage"></div></section>`,
    `<section class="pl-table"><div class="row head"><div>Treatment</div><div>30 min</div><div>60 min</div><div>90 min</div><div>120 min</div></div>${PRICE_ROWS.map(
      (r) =>
        `<div class="row"><div class="name">${r.href ? `<a href="${r.href}">${esc(r.name)}</a>` : esc(r.name)}${r.note ? `<small>${esc(r.note)}</small>` : ""}</div>${r.p
          .map((v, i) => `<div class="p"><i>${[30, 60, 90, 120][i]} min</i>${v === null ? "&ndash;" : `$${v}`}</div>`)
          .join("")}</div>`,
    ).join("")}</section>`,
    `<section class="pl-packs"><h2>Packages</h2><ul>${PACKS.map((k) => `<li><h3>${esc(k.name)} <b>$${k.price}</b></h3><p>${esc(k.what)}</p></li>`).join("")}</ul></section>`,
    `<section class="pl-band"><h2>Booking</h2><ul><li>Book online or call ${PHONE}</li><li>Bookings need at least 24 hours' notice</li><li>Gift vouchers are available by phone</li></ul></section>`,
    treatmentNav("Read about each treatment"),
    `</div>`,
  ].join(""),
};

const gift: JoomlaPage = {
  alias: "gift-vouchers",
  title: "Gift Vouchers",
  page_title: "Massage Gift Vouchers Canberra | Pro Thais Massage",
  parent: "",
  metadesc: "Buy a Pro Thais Massage gift voucher by phone on (02) 6156 4755. Sent instantly to your inbox for free, or by registered mail for $10.",
  html: [
    `<div class="pt-landing pt-gift">`,
    `<section class="pl-hero"><div class="copy"><h1>Gift vouchers</h1><p class="lede">Give someone time to relax. Buy a Pro Thais Massage gift voucher over the phone and have it in your inbox straight away, ready to email, text or print.</p><div class="acts"><a class="btn btn-plum" href="${TEL}">Call ${PHONE} to buy</a><a class="btn btn-line" href="/thai-massage-price-list">See the price list</a></div></div><div class="shot"><img src="${IMG}/gift.jpg" alt="A Pro Thais Massage gift voucher tied with a gold ribbon"></div></section>`,
    `<section class="pl-steps"><h2>How it works</h2><ol><li><h3>Call us</h3><p>Phone <a href="${TEL}">${PHONE}</a> and tell us what you would like to give.</p></li><li><h3>Pay over the phone</h3><p>We take payment over the phone while you are on the call.</p></li><li><h3>Receive your voucher</h3><p>Instant vouchers arrive in your inbox. Email it, text it or print it.</p></li></ol></section>`,
    `<section class="pl-packs" style="padding-top:0"><h2>Delivery</h2><ul><li><h3>To your inbox <b>Free</b></h3><p>An instant gift voucher delivered by email.</p></li><li><h3>Registered mail <b>$10</b></h3><p>A printed voucher sent by registered mail.</p></li><li><h3>Postage times</h3><p>Usually 1 to 2 business days within the ACT and 2 to 3 business days to NSW.</p></li></ul></section>`,
    `<section class="pl-band"><h2>Terms</h2><ul><li>Valid for 3 years from the date of purchase</li><li>Gift vouchers are non-refundable</li><li>$10 fee for registered mail delivery</li></ul></section>`,
    `<section class="pl-packs"><h2>Gift ideas</h2><ul>${PACKS.map((k) => `<li><h3>${esc(k.name)} <b>$${k.price}</b></h3><p>${esc(k.what)}</p></li>`).join("")}</ul></section>`,
    `</div>`,
  ].join(""),
};

const SHOP: Photo[] = [PHOTO.recep, PHOTO.single, PHOTO.hall, PHOTO.twin, PHOTO.foot];
// the shop's photos moving slowly past; the set is repeated so the loop has no visible join
const scroller = `<div class="pt-scroll tall"><div class="track">${[0, 1, 2, 3]
  .map((n) => SHOP.map((p) => `<img src="${IMG}/${p.file}" alt="${n ? "" : esc(p.alt)}"${n ? ' aria-hidden="true"' : ""} width="${p.w}" height="${p.h}">`).join(""))
  .join("")}</div></div>`;

const about: JoomlaPage = {
  alias: "best-massage-canberra",
  title: "Best Massage Canberra",
  page_title: "About Pro Thais Massage | Thai Massage in Griffith, Canberra",
  parent: "",
  metadesc: "Pro Thais Massage is a specialist Thai massage business in Griffith, Canberra. Organic oils, traditional Thai techniques and a calm place to unwind.",
  html: [
    `<div class="pt-landing pt-about">`,
    `<section class="pl-lead"><p class="kicker">About Pro Thais Massage</p><h1>Heal. Relax. Unwind.</h1><p class="lede">We are a specialist Thai massage business in Griffith, Canberra. We combine organic oil therapy with traditional Thai techniques to ease stress, release tension and help your body recover.</p>${buttons}</section>`,
    `<section class="pl-cols"><div><h2>A 2,500-year-old tradition</h2>${ps([
      "Thai massage, known in Thailand as nuad phaen boran or nuad Thai, dates back around 2,500 years. It was preserved by the country's monks and nuns and handed down through the generations.",
      "It takes a holistic view of health: that wellbeing comes from the body, mind and spirit being in balance. Over the centuries it has been shaped by neighbouring traditions, including Burmese, Cambodian, Chinese, Laotian and Malay practices.",
      "It is a non-invasive, drug-free therapy.",
    ])}</div><div><h2>How Thai massage works</h2>${ps([
      "Thai massage stands apart from other styles. Instead of gliding and kneading, it uses stretching, pulling and rocking to relieve stress and tension.",
      "Stress, emotional strain and tiredness make muscles tense and tighten, most often in the area between the head and shoulders. Many people hold that tension without realising. Over time the muscles shorten, and headaches and a stiff neck follow.",
      "Thai massage works on those blockages and imbalances so the body can settle back into its natural state.",
    ])}</div></section>`,
    `<section class="pl-say"><blockquote>Our organic oil therapy goes beyond relaxation. People carry stress at all times. Some notice it and some do not, and stress in your body can also affect your mental and emotional state.<cite>Tina Aajaee, Pro Thais Massage</cite></blockquote></section>`,
    `<section class="pl-band"><h2>What Thai massage is used for</h2><ul>${[
      "Back pain",
      "Tension headaches",
      "General muscular aches and pains",
      "Circulation and lymphatic drainage",
      "Calming the nervous system",
      "Muscle and joint flexibility",
      "Tired feet",
      "A stiff neck and shoulders",
      "Low energy",
    ]
      .map((b) => `<li>${b}</li>`)
      .join("")}</ul></section>`,
    `<section class="pl-know"><h2>Your first visit</h2><ul>${FIRST_VISIT.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`)
      .join("")}</ul></section>`,
    `<section class="pl-find"><div><h2>Find us in Griffith</h2><dl><dt>Address</dt><dd>10A Barker Street, Griffith ACT 2603</dd><dt>Phone</dt><dd><a href="${TEL}">${PHONE}</a></dd><dt>Email</dt><dd><a href="mailto:${EMAIL}">${EMAIL}</a></dd></dl></div><div class="side"><h2>Ready when you are</h2><p>Book online in a minute, or call and we will help you choose a treatment.</p>${buttons}</div></section>`,
    scroller,
    `</div>`,
    ld({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FIRST_VISIT.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }),
  ].join(""),
};

const contact: JoomlaPage = {
  alias: "book-a-massage",
  title: "Contact Us",
  page_title: "Contact Pro Thais Massage | Griffith, Canberra",
  parent: "",
  metadesc: "Contact Pro Thais Massage at 10A Barker Street, Griffith ACT 2603. Call (02) 6156 4755 or book your massage online.",
  html: [
    `<div class="pt-landing pt-contact-page">`,
    `<section class="pl-contact"><div><h1 style="font-size:max(4rem,2.2rem)">Contact us</h1><p>Call us or book online. We look forward to seeing you.</p><dl><dt>Address</dt><dd>10A Barker Street, Griffith ACT 2603</dd><dt>Phone</dt><dd><a href="${TEL}">${PHONE}</a></dd><dt>Email</dt><dd><a href="mailto:${EMAIL}">${EMAIL}</a></dd></dl>${buttons}<p style="margin-top:2rem">Bookings need at least 24 hours' notice before your treatment. You may get a confirmation call, text or email from us, and arriving late can affect your booking.</p></div><div class="pl-map"><iframe src="${MAP}" title="Map showing Pro Thais Massage at 10A Barker Street, Griffith" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe><div class="pin"><strong>Pro Thais Massage</strong><span>10A Barker Street, Griffith ACT 2603</span><a href="https://www.google.com/maps/dir/?api=1&amp;destination=10A+Barker+Street+Griffith+ACT+2603" target="_blank" rel="noopener">Get directions</a></div></div></section>`,
    `</div>`,
  ].join(""),
};

const servicesIndex: JoomlaPage = {
  alias: "massage-services-canberra",
  title: "Massage Services Canberra",
  page_title: "Massage Services in Canberra | Pro Thais Massage",
  parent: "",
  metadesc: "Thai, remedial, deep tissue, aromatherapy, foot reflexology, full body and sports massage in Griffith, Canberra. See each treatment, prices and book online.",
  html: [
    `<div class="pt-landing pt-services">`,
    `<section class="pl-lead svc"><p class="kicker">Pro Thais Massage, Griffith</p><h1>Massage services in Canberra</h1><p class="lede">Seven treatments, all drawing on traditional Thai technique. Choose the one that suits how your body feels today, or call us and we will help you decide.</p>${buttons}</section>`,
    treatmentNav("Our treatments"),
    `<section class="pl-band"><h2>Good to know before you book</h2><ul><li>Sessions run from 30 minutes to two hours</li><li>Health fund rebates on remedial massage</li><li>Bookings need at least 24 hours' notice</li><li>Three signature packages from $120</li><li>Gift vouchers available by phone</li><li>At the Griffith shops, 10A Barker Street</li></ul></section>`,
    `</div>`,
  ].join(""),
};

/** Everything the search set-up needs: where the pages live, what each is for, and the price list. */
export const prothaisSeo = {
  site: SITE,
  book: BOOK,
  phone: PHONE,
  email: EMAIL,
  pages: [
    { path: "/", name: "Home", about: "Overview of Pro Thais Massage, treatments, packages and how to book." },
    { path: "/best-massage-canberra", name: "About Pro Thais Massage", about: "Who we are, the history of Thai massage, how it works and what to expect on a first visit." },
    { path: "/services", name: "Massage services", about: "All seven treatments with links to each." },
    ...SERVICES.map((x) => ({ path: SERVICE_PATH[x.alias], name: x.h1, about: x.lede })),
    { path: "/thai-massage-price-list", name: "Price list", about: "Prices for every treatment and the three signature packages." },
    { path: "/gift-vouchers", name: "Gift vouchers", about: "How to buy a gift voucher by phone, delivery options and terms." },
    { path: "/contact-us", name: "Contact", about: "Address, phone, email, map and booking notes." },
  ],
  prices: PRICE_ROWS.map((r) => ({ name: r.name, note: r.note ?? "", p: r.p })),
  packs: PACKS,
};

export const prothaisContent: JoomlaContentPack = { pages: [about, contact, servicesIndex, priceList, gift, ...SERVICES.map(servicePage)], hideMenu: [] };
