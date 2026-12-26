# SG Tenancy Stamp & Deposit (`sg-tenancy-stamp`)

**Live App**: https://peterkuo.github.io/sg-tenancy-stamp/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable calculator & handover checklist for Singapore residential tenancies (`SG` region only). Computes **IRAS Lease Stamp Duty**, upfront move-in cash (**Security Deposit** + 1st month advance rent + stamp duty), **Diplomatic Clause** notice/exit timeline, and **Minor Repair Cap** split with an interactive move-out checklist.

> **Disclaimer**: For local estimation reference only (Singapore IRAS & 2025–2026 tenancy norms) — not official legal, tax, or financial advice. Always verify your signed Tenancy Agreement (TA) and confirm exact duty on the official IRAS myTax Portal.

## Features

- **IRAS Lease Stamp Duty Calculator**: Computes 0.4% of total rent for leases ≤ 4 years (48 months), 0.4% of 4× Average Annual Rent (AAR) for leases > 4 years, S$1,000 AAR exemption, S$1 minimum, and IRAS round-down to the nearest dollar, plus the 14-day stamping deadline.
- **Upfront Move-in Cash Breakdown**: Combines 1st-month advance rent, 1-month or 2-month security deposit, and stamp duty into one clear total.
- **Diplomatic Clause & Milestone Timeline**: Pure SVG timeline showing lease start, 30-day defect warranty expiry, earliest diplomatic notice (`12+2` or `10+2`), earliest diplomatic exit, pro-rated agent fee ratio, and lease end date.
- **Minor Repair Cap & Handover Checklist**: Interactive S$150 / S$200 / S$250 per-item repair split estimator and a persistent 6-point Singapore tenancy handover & deposit recovery checklist.
- **100% Local & Offline**: All inputs and checklist states stay in browser `localStorage` on your device. Zero runtime CDN dependencies, zero uploads.
- **Languages**: Supports English (`en`) and Simplified Chinese (`zh-CN`) per `(A)`-class region-specific Beta rules (`SG`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/sg-tenancy-stamp/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
