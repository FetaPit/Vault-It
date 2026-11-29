# Connecting Cash Money to your money

Researched November 2026. Products change, so recheck before paying for anything.

## What's available

| Tool | Claude link | What Claude gets | Notes |
|---|---|---|---|
| **Xero** | Official connector in Claude's directory, made by Xero | P&L, balance sheet, cash position, aged debtors and creditors, top customers, org info | Read-only. One Xero organisation at a time. Works on any Xero business plan |
| Xero (local) | Open-source `@xeroapi/xero-mcp-server` (npm), for Claude Desktop or Claude Code | Same, plus create and update invoices and contacts | Needs a Xero developer app (client ID and secret). Can write, so approve every change |
| Meridian Connector for Xero | Third-party connector in Claude's directory | Full read and write to Xero | Not made by Xero |
| **Tide** | None | Nothing direct | No official connector or public API. Use CSV exports, Tide's own free tools, or an Open Banking bridge (below) |
| Tide via TrueLayer for Agents | Official TrueLayer connector for Claude (agents.truelayer.com), free, read-only, 90-day consent | Balances, transactions, spending by category | Tide (UK) is on TrueLayer's bank network (untied's TrueLayer bank list, April 2026), but TrueLayer for Agents says it is for personal current accounts. Try it first because it is free; if Tide is missing from its picker, use BankSync |
| Tide via BankSync | Hosted MCP server in Claude's connector directory (mcp.banksync.io), Open Banking through Salt Edge (FCA AISP) | Accounts, balances, transactions, daily refresh | Standard plan from about $7 a month after a 14-day trial. Not made by Tide; read-only if you give it read scopes only |
| Tide via UKBankConnect | MCP server using TrueLayer | Statement-style transactions | About £2.50 per connected account. Read-only |
| **Stripe** | Official connector | Payments, payouts, fees, balance | Good for sales income |
| Google Calendar | Official connector | Add tax deadlines as events | Ask before creating events |
| Google Drive / Sheets | Official connectors | Profile and ledger in the `Cash Money` folder, receipts, Tide CSVs | Sign both connectors in as the same Google account, the one that owns the folder. Google's Sheets server wants an on-screen approval for files owned by anyone else, and cloud sessions cannot show it, so you get `Permission denied for document` |
| Companies House | Free public API (key needed) | Company details, filing history, officers, deadlines | Read is simple. Filing needs OAuth and approved software |
| HMRC MTD APIs | Only through HMRC-recognised software | — | Claude can't file to HMRC directly. Use Tide, Xero or other recognised software |

## How Tide connects to other tools

Tide has bank feeds into Xero (updates about every 2 hours), FreeAgent (every 24 hours), QuickBooks, Sage and others through Open Banking. So **Tide → Xero → Claude** is the cleanest live route for a company that keeps books. For a sole trader who only wants balances and transactions in front of Claude, **Tide → TrueLayer for Agents or BankSync → Claude** is cheaper and needs no accounting software.

## What Tide does on its own (prices checked 29 Nov 2026, all + VAT)

- **Free on every plan**: Making Tax Digital tools for sole traders (Self Assessment form generator with a live tax estimate, quarterly MTD filings to HMRC), auto-categorisation of income and expenses, bulk categorising, receipt capture, a linked **Tax Saver** account that earns interest, 3 invoices or quotes a month, read-only access for your accountant, connecting external bank accounts, and Open Banking feeds into Xero, Sage, FreeAgent, QuickBooks, KashFlow, ClearBooks, Crunch and Coconut (feeds update every 24 hours; QuickBooks daily, FreeAgent daily). Not for Self Assessment if you are in the Construction Industry Scheme.
- **Tide Accounting**: £13.99 a month for sole traders, £19.99 for limited companies. Adds VAT returns to HMRC (not on the Flat Rate Scheme), cash flow and profit insights, downloadable financial reports.
- **Admin Extra**: Tide Accounting plus Invoice Assistant, £17.99 sole trader or £24.99 limited company. One month free for new accounts.
- **Invoice Assistant** alone: £5.99 a month for unlimited invoices and quotes, auto-chasing and auto-matching. **Get Invoices Paid** (£9.99) bundles it with cheaper payment-link fees (0.79% + 9p instead of 1.5% + 9p).
- **Xero Connector**: £6.99 a month, on Smart plans and above. Sends Tide's categories, invoices and bills into Xero for one-click reconciliation; the free Open Banking feed sends transactions only.
- **Account plans**: Lite free, Smart £12.49, Pro £27.49, Max £69.99 a month. Max includes payroll software.
- **Doesn't do**: Corporation Tax returns (CT600), Companies House annual accounts, or payroll filing below Max. Tide shows a Corporation Tax estimate but does not file it.
- **Exports**: transaction CSV and PDF statements from the app or web (Account → Statements). On Android, share the CSV straight into the Drive folder `Cash Money/Tide statements` and Cash Money picks it up.

## Do you need Xero?

| Your situation | Verdict |
|---|---|
| Sole trader, not VAT registered | **Probably not.** Tide's free MTD tools file your quarterly updates and tax return. Cash Money works from Tide CSV exports |
| Sole trader, VAT on standard scheme | **Probably not.** Tide Accounting covers VAT returns for less than most Xero plans |
| Sole trader, VAT Flat Rate Scheme | **Yes, or another MTD VAT tool.** Tide Accounting can't file Flat Rate returns |
| Limited company, you have an accountant | **Ask them.** Most UK accountants work in Xero. If they do, keep it: it's also Claude's best live link |
| Limited company, doing it yourself | **Keep Xero or similar.** You need proper double-entry books for annual accounts and the director's loan account. Tide doesn't produce year-end accounts, and HMRC's free CT600 filing closed on 31 March 2026, so you'll also need CT filing software |
| You want Claude to see live numbers without exporting files | **Xero is the only official route** right now |

The main reason to keep Xero alongside Tide is the official Claude connector. If you're a simple sole trader, you're likely paying for something Tide already gives you.

## Setting up

1. **Xero**: claude.ai → Settings → Connectors → browse → Xero → Connect, and sign in to Xero. Then in Xero, connect your Tide account under Bank accounts → Add bank account → Tide.
2. **Tide CSV**: Tide app or web → your account → Statements → choose dates → CSV. Drop the file into the chat.
3. **Stripe and Google Calendar**: claude.ai → Settings → Connectors.
4. **This skill**: see the README in this folder.
