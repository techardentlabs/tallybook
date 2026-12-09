# Changelog

All notable changes to TallyBook are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Range filter (Alt+F12) on the Day Book, voucher registers and Ledger Vouchers. It filters by period, ledger, group (including its sub-groups), debit or credit, amount from/to, voucher type, voucher number, reference and narration, and every condition must match. In the Day Book, ledger, side and amount are checked on the same entry. In Ledger Vouchers they apply to the ledger's own line, and Ledger/Group mean the other side of the voucher. Running balances, opening and closing stay unfiltered, and a Filtered Total row shows the totals of the visible lines.

### Fixed
- Yes/No prompts (Quit, Accept, Delete and the rest) answer from the keyboard on macOS: Return or Enter takes Yes, Esc or N takes No, Y takes Yes, and the arrows or Tab move the highlight. Before, the field under the prompt could swallow Return, so Esc then Return did not quit a voucher and Yes had to be clicked. Every prompt now starts on Yes, as in TallyPrime.

## [0.3.2] - 2026-11-17

### Fixed
- Clicking a row in a list panel now picks it on mouse click (as menus do) instead of on button press, for Windows.
- Esc now leaves a screen in one press even when a list is open; before, the first Esc only closed the list.

## [0.3.1] - 2026-11-17

### Added
- POS receipt printing.

### Fixed
- Pressing Enter on an empty list field (Taxability, Percentage of calculation, State, Registration type and other pickers) now picks the highlighted item instead of skipping the field.
- In vouchers, Enter on the first empty Account/item/employee row picks the highlighted entry instead of showing "Select a ledger".
- List panels no longer change the highlighted row when the mouse pointer is only resting over them; the highlight follows real mouse movement.

## [0.3.0] - 2026-11-03

### Added
- Job Work: "Enable Job Order Processing" in F11 adds Job Work Out Order, Job Work In Order, Material Out and Material In vouchers. Orders record Duration of Process and Nature of Processing; Material Out/In pick the Order No(s), fill the pending components or finished goods, move stock to or from the job worker's godown at cost, and consume components on receipt when the voucher type allows it. Godowns can be marked "Our Stock with Third Party" or "Third Party Stock with Us" (the latter stays out of your stock value). Reports: Job Work Orders Summary, Components Order Summary, Job Work Out/In Orders Book, Material Out/In Register, Material Movement Register, Stock with Job Worker, Stock from Party, Issue and Receipt Variance Analysis.
- Godowns can be altered (Alter → Godown).
- Point of Sale: a Sales voucher type with "Use for POS invoicing" opens POS invoices with Cash as the party, quantity defaulting to 1, Cash Tendered and Balance, and Alt+I for multi-mode payment (gift voucher, card, cheque/DD, cash). POS classes fix the payment ledgers. Scanning or typing an item's alias picks the item. POS Register under Account Books.
- Voucher classes in invoices: "Default Accounting Allocations for each Item in Invoice" splits item values across ledgers, and "Additional Accounting Entries" (percentage, flat, on subtotal, on quantity, rounding, user-defined, Remove if Zero) are calculated below the items. The class used is remembered when altering.
- Security: TallyPrime's facility list (87 facilities) with Type of Access (Full Access, Create, Alter, Display, Print and so on) in security levels, voucher-type rules (disallow Vouchers, allow Sales), back-dated voucher limits and cut-off date, and auto lock on idle time. Every screen and menu is checked in one place: denied entries are greyed and show "No Access Allowed!", and denied changes are never written.
- TDS and TCS: interest for late deduction and late payment (1% and 1.5% per month or part) and the ₹200-a-day late filing fee, shown in a new Interest and Late Fee report and payable through TDS/TCS payment. TCS payment and Form 27EQ reports.
- e-TDS return files for the quarterly statement in Protean's file format: Form 26Q and 27EQ up to 2025-26, Form 140 and 143 from 2026-27, with a list of missing details before export. Deductor details gain the fields the file needs.
- Payroll statutory reports: PF Monthly Statement with ECR file export (Alt+E), Form 3A, Form 6A, and ESI Monthly Statement with the monthly contribution upload file. Employees gain EPS and ESI fields.
- Split Company Data (Alt+Y → Split): Verify Data, then split from a date into a new company with closing balances, pending bills, stock, batches and unreconciled bank entries carried as opening; the original company is not changed and the opening trial balance is reconciled on screen.
- Group Company: combines member companies read-only for Balance Sheet, Profit & Loss, Trial Balance and other reports (Alt+K → Group Company, or Alt+F3).
- JSON data exchange: import and export masters and transactions in TallyPrime's JSON format through Alt+O and Alt+E.

### Changed
- Voucher type name box widens to fit long names.

## [0.2.1] - 2026-11-03

### Changed
- EPF wage ceiling is ₹25,000 a month from 17 September 2026 (₹15,000 before). September 2026 payroll is split by days, ₹15,000 up to the 16th and ₹25,000 from the 17th. Contribution rates are unchanged. PF pay heads using the statutory ceiling pick this up automatically; a custom ceiling is left as entered.

### Fixed
- Day Book shows the party under Particulars for receipts, payments and invoices, as TallyPrime does, instead of the cash or bank ledger.

## [0.2.0] - 2026-11-03

### Added
- Multiple companies: each company has its own data file and its own TallyVault. Select Company at start-up, F3 to change company, Alt+F3 for Company Info (Select, Shut, Create, Alter, Change TallyVault), Ctrl+F3 to shut. Existing data opens as the first company without being moved.
- Manufacturing: Bill of Materials on stock items (Set/Alter Components), Manufacturing Journal with components, co-products, by-products, scrap and additional costs, plus Cost Estimation, Job Costing and Material Requirement reports. Stock Journal gets Ctrl+H (Change Mode).
- Batches in vouchers: with "Maintain batches" on in F11, invoices, delivery/receipt notes, rejections and stock journals ask for batch allocations for batch-wise items.
- Price levels: "Enable multiple price levels" in F11, a "Price level applicable" field on party ledgers, and invoices fill the rate and discount from the price list after the quantity.
- Voucher classes: a voucher type with classes asks for the class when a voucher is opened, and the class lines are filled in after the first amount.
- Foreign currency: "Currency of Ledger" on ledgers. Entering an amount for such a ledger asks for the foreign amount and rate of exchange, and the voucher shows "Forex: $100.00 @ ₹ 84/$ = ₹ 8,400.00".
- Income-tax Act, 2025: TDS and TCS natures carry their new section (e.g. 393(1) Sl. No. 6(i)) and rates from 1 April 2026, while earlier vouchers keep the 1961 sections. Scrap and timber TCS move to 2%. The quarterly TDS report is titled Form 140 for 2026-27.
- Payroll: income tax on salary by slab under the new or old regime (with rebate, surcharge and cess), gratuity under the Labour Codes (including fixed-term employees after one year), Income Tax Declarations, editable Income Tax Slabs, and Income Tax Computation and Gratuity reports.
- Bill-wise details have a "Due Date, or Credit Days" column, defaulted from the ledger's credit period, with the "Check for credit days" limit enforced.
- TDS and cost-centre details are asked again when a voucher is altered, with the earlier allocations filled in.

### Changed
- Post-dated vouchers stay out of ledger balances and ledger reports until their date.
- Stock vouchers show "Inventory Voucher Creation" in the title strip.

### Fixed
- Batch Summary values each batch by its share of the line instead of the whole line value.
- Typing works in batch allocation and other popups that block the keys behind them.
- Popups with a list no longer sit under the "List of …" panel, and list headings no longer read "List of List of …".
- Turning on inventory could fail with a duplicate voucher type error.
- F3, Alt+F3 and Ctrl+F3 ask before discarding an unsaved voucher.

## [0.1.5] - 2026-11-03

### Added
- TallyVault now encrypts company data at rest (SQLCipher in the desktop app, AES-GCM in the browser) and encrypts backups. Set, change or remove it under Company (Alt+K) → Company Security. A lost password cannot be recovered.
- Sales and Purchase invoices ask for a Tracking No. when the party has pending Delivery/Receipt Notes or Orders, fill in the pending items, and link them. Delivery and Receipt Notes ask for an Order No.
- Balance Sheet and Profit & Loss A/c: Alt+F1 detailed view, F12 options (vertical layout, percentages, working capital, gross profit section, hide zero balances) and Ctrl+F filter.
- Bills Receivable and Payable: ageing columns (0–30, 30–60, 60–90, over 90 days) via F12.

### Fixed
- An invoice raised against a Delivery Note or Receipt Note no longer changes stock a second time.
- Report screens no longer crash when rows change (the company header and pinned Grand Total are drawn without altering the table).

## [0.1.4] - 2026-11-03

### Added
- 40% GST rate (applies from 22 September 2025). 12% and 28% stay available for earlier invoices.

### Fixed
- Trial Balance includes Opening Stock under Stock-in-Hand, so it no longer shows a false opening difference when stock items have opening balances.

## [0.1.3] - 2026-11-03

### Fixed
- GSTR-1: invoices to unregistered buyers in other states go to B2C (Large) above ₹1 lakh from 1 August 2024 (previously ₹2.5 lakh), as notified by CBIC.
- Alt+N (e-Invoice Details) and Alt+W (e-Way Bill Details) now work from the keyboard in an altered invoice.
- TDS Deductor Details (TAN, deductor type, responsible person) is reachable from the Company menu (Alt+K), so Form 26Q has the company TAN.
- The TallyVault field no longer claims to encrypt data; it is a password asked before the company opens.
- Company Features (F11) groups TDS, TCS, e-invoicing and e-way bill under Statutory & Taxation and drops an outdated note.

## [0.1.2] - 2026-11-03

### Fixed
- GSTR-1 HSN/SAC summary now uses the HSN code and GST rate of each stock item on item invoices, instead of showing "(not set)" when the sales ledger has no HSN.

## [0.1.1] - 2026-11-03

### Fixed
- Company Features (F11) showed a blank screen on a fresh install; statutory, banking and payroll tables are now created at start-up.
- Backups now include every table (payroll, TDS, banking, cost centres, budgets, price lists, batches, currencies, users). Previously only core accounting and inventory data was saved.

## [0.1.0] - 2026-11-02

First public preview.

### Added
- Gateway of Tally style home, keyboard-first navigation, Go To (Alt+G), F11 features, F12 report configuration.
- Accounting vouchers (F4–F9, Alt+F5, Alt+F6) with bill-wise details, post-dated vouchers, bank allocations.
- GST invoices, GSTR-1, GSTR-3B, GSTR-2B reconciliation, HSN summary, tax analysis, e-invoice and e-way bill JSON.
- Inventory: stock items, groups, categories, units, godowns, batches, price levels and lists, stock vouchers, FIFO/LIFO/average/last-purchase/standard costing, stock reports.
- Reports: Balance Sheet, P&L, Trial Balance, Day Book, ledgers, registers, Cash/Bank Book, Cash Flow, Funds Flow, ratios, statistics, outstandings.
- Payroll, cost centres, budgets, interest calculation, TDS/TCS, banking and cheque management, multi-currency.
- Security: users, roles, password policy, TallyVault password, edit log.
- Data: backup and restore, Tally XML import/export, Excel/CSV import, print, e-mail and WhatsApp share.
- Automatic updates on macOS, Windows and Linux.

### Known limitations
- Builds are not code-signed or notarised yet.
- Some voucher-entry hooks (foreign currency popup, voucher classes, batch allocation, price-list rates, order tracking) are not connected; see GAPS.md.
