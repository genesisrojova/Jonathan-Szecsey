// The Playbook: how to use every page, step by step. Shown at /playbook.
// Each step's `shot` is a picture in public/playbook-shots. When a screen changes, retake its picture and check its words here.

export type PlaybookStep = {
  title: string;
  text: string;
  /** File name without .jpg. */
  shot: string;
  /** A computer screen instead of a phone screen. */
  wide?: boolean;
  /** Not a step to follow, so it gets no number. */
  extra?: boolean;
};

export type PlaybookTopic = {
  key: string;
  title: string;
  /** Name in components/Icon.tsx. */
  icon: string;
  /** One line for the list of topics. */
  short: string;
  /** What the page is for. */
  what: string;
  when: string;
  /** The page this topic is about. */
  open: { href: string; label: string };
  steps: PlaybookStep[];
  goodToKnow: string[];
};

export const FIRST_TIME = [
  { topic: "settings", text: "Fill in your business details" },
  { topic: "prices", text: "Add what you grow, your prices and how many you have" },
  { topic: "customers", text: "Add each restaurant once" },
  { topic: "sales", text: "Record your first delivery" },
];

/** Topics in the order the farm needs them. `photo` is a picture in src/assets/playbook. */
export const GROUPS = [
  { title: "Get set up", note: "Do this once, before the season starts.", photo: "barn", topics: ["start", "settings"] },
  { title: "Delivery day", note: "Every Thursday, once the boxes are dropped off.", photo: "greens", topics: ["sales", "mileage"] },
  { title: "Buying and growing", note: "Whenever money goes out.", photo: "seedlings", topics: ["expenses", "equipment", "labor"] },
  { title: "Chefs and prices", note: "Each new season, and each new restaurant.", photo: "tomatoes", topics: ["customers", "prices"] },
  { title: "Tax time", note: "A look once a month, and the big one in January.", photo: "rows", topics: ["salesTax", "deadlines", "cpa"] },
] as const;

export const PLAYBOOK: PlaybookTopic[] = [
  {
    key: "start",
    title: "Getting around",
    icon: "dashboard",
    short: "Sign in, search, notifications, history, and where to find things",
    what: "Everything is one or two taps away. The bar at the bottom of your phone is always there. On a computer, the same pages are listed down the left side.",
    when: "Read this first.",
    open: { href: "/", label: "Open Home" },
    steps: [
      { title: "Sign in", text: "Enter the email and password you were given. You stay signed in for 30 days on your own phone. If you forget your password, tap Forgot your password.", shot: "start-1" },
      { title: "Go through the short setup", text: "The first time you sign in, six short steps help you choose your own password, turn on two-step sign-in, fill in your business details and add a few customers and prices. You can skip any of it and come back later from Settings.", shot: "start-2" },
      { title: "Look at Home", text: "The big number is your sales for the year. Under it, Paid so far and Still owed show how much of that has reached you. Below are your money out and how much to set aside for tax.", shot: "start-3" },
      { title: "Search for anything", text: "Type in the box on Home to search everything: customers, sales, expenses, trips, tax dates, settings and this playbook. Try a name, an amount, an invoice number or a date like June 3. It looks through every year. Tap a result to open it.", shot: "start-search" },
      { title: "Tap the bell to see your notifications", text: "It is at the top right of every page. The number shows how many things need you: changes other people made, dates coming up, invoices that are late or due this week, items running low, and what is left to finish. Tap one to open it. It leaves the list once it is dealt with.", shot: "start-bell" },
      { title: "Know when someone else changes your books", text: "When your CPA, or anyone else you give a login, adds, changes or removes something, it shows at the top of your notifications with their name, what they did and when. Tap one to see the old and the new value. Tap Mark as seen to clear them. They stay in the History.", shot: "start-bell-changes" },
      { title: "Open the History to see every change", text: "Scroll to the bottom of Home and tap History. It lists everything added, changed or removed in the app, by you or anyone else: who, when, and what it said before. Pick a section or a person to narrow it down. Nobody can edit or delete it.", shot: "start-history" },
      { title: "Tap the green + to record something", text: "It opens the four things you record most: a sale, an expense, a trip, or paid help.", shot: "start-4" },
      { title: "Tap More to see every page", text: "Equipment, customers, prices and inventory, taxes, settings and this playbook are all here.", shot: "start-5" },
      { title: "See each month", text: "On Home, tap Month by month to compare sales, expenses and profit for each month.", shot: "start-6" },
      { title: "Clear your to-do list", text: "On Home, tap the to-do tab. It lists what to fix, such as an overdue invoice or a missing receipt. Tap a line to go straight to it. You can also email a month's summary and receipts from here.", shot: "start-7" },
      { title: "Signing in on a new phone or computer", text: "Once two-step sign-in is on, a new device asks for a 6-digit code after your password. Open the authenticator app on your phone and type the code it shows. Leave the box ticked on your own device and you won't be asked there again. Untick it on a borrowed one.", shot: "start-code", extra: true },
      { title: "On a computer", text: "Use the same web address and the same sign-in. Anything you add on your phone shows up here too.", shot: "start-wide", wide: true, extra: true },
    ],
    goodToKnow: [
      "The year at the top of the screen decides which year you are looking at. When you save an entry from another year, the app switches to that year for you.",
      "Every page has its own search box too. The one on Sales looks only through sales, the one on Expenses only through expenses, and so on.",
      "On a computer, open Sales, Expenses, Mileage or Labor on the left, then press the Add button at the top.",
      "The tax set-aside is a rough guess. Your CPA gives you the real number.",
    ],
  },
  {
    key: "sales",
    title: "Sales",
    icon: "sales",
    short: "Record deliveries, send invoices, track who has paid",
    what: "Every delivery or order goes here. The app adds up the items, numbers the invoice, works out the due date, and shows you who still owes you.",
    when: "After each delivery, usually Thursday.",
    open: { href: "/sales", label: "Open Sales" },
    steps: [
      { title: "Open Sales and tap Add sale", text: "Sales is in the bar at the bottom of your phone.", shot: "sales-1" },
      { title: "Pick the date and the customer", text: "Today's date and the next invoice number are filled in for you. Leave Payment due empty and the app uses that customer's payment terms.", shot: "sales-2" },
      { title: "New customer? Add them right there", text: "Pick + Add a new customer at the top of the Customer list. You get every field from the Customers page, but only the name is needed. Tap Save customer, or just save the sale, and they are on your customer list.", shot: "sales-3" },
      { title: "Check or change a customer's details", text: "Pick a customer and their contact, email, payment terms and delivery day show under the name. Tap See or change customer details to open the rest. Your changes save with Save customer or with the sale.", shot: "sales-customer" },
      { title: "Add the items", text: "Pick an item from your list and type how many. The price fills in, the total adds itself up, and you see how many will be left in stock. Tap Add item for the next one. Leave What was sold empty and the app writes it for you.", shot: "sales-4" },
      { title: "Tap Save sale", text: "If they paid you at the door, fill in Date paid first. If they pay later, leave it empty.", shot: "sales-5" },
      { title: "See it in the list", text: "Each sale shows whether it is paid, when it is due, or how many days it is overdue.", shot: "sales-6" },
      { title: "Send the invoice", text: "Tap the sale to open it, then scroll down to the invoice. Open the PDF to check it, or tap Email invoice to send it.", shot: "sales-7" },
      { title: "When the money comes in, tap Mark paid today", text: "Tap Unpaid only to see just the open invoices. If one is late, Email reminder writes a polite message for you.", shot: "sales-8" },
      { title: "See what was changed on this page", text: "Scroll to the bottom of the page and tap History. It opens a list of every sale that was added, changed or removed. Expenses, Mileage and the other sections each have their own at the bottom.", shot: "sales-history" },
      { title: "Give a credit for poor quality", text: "Add a sale and change Type to Credit or refund to customer. The credit comes off that customer's next invoice.", shot: "sales-9" },
      { title: "On a computer", text: "The same list with more on one screen. Download Excel saves exactly what is showing.", shot: "sales-wide", wide: true, extra: true },
    ],
    goodToKnow: [
      "Short on an item at delivery? Open the sale, lower the quantity and save. Your stock corrects itself, and you don't need a credit for that.",
      "Changing a price on Prices & inventory does not change sales you already saved.",
      "For a farm stand or an event, change Type to Other and type your own name for it. It counts as a sale.",
      "The address, phone, email and ways to pay printed on your invoices are at the bottom of the Sales page, under Details on your invoices.",
    ],
  },
  {
    key: "expenses",
    title: "Expenses",
    icon: "expenses",
    short: "Record what you buy and keep the receipt",
    what: "Every farm purchase goes here with a photo of the receipt. Each one gets a category that matches the farm tax form, so your CPA does not have to sort them.",
    when: "Right when you buy something, before the receipt gets lost.",
    open: { href: "/expenses", label: "Open Expenses" },
    steps: [
      { title: "Open Expenses and tap Add expense", text: "You can also tap the green + and pick Expense.", shot: "expenses-1" },
      { title: "Fill in who, what and how much", text: "Type the seller, what you bought and the amount.", shot: "expenses-2" },
      { title: "Pick a category and how you paid", text: "Choose the closest category. If you used a personal card by mistake, still record it and pick Personal card.", shot: "expenses-3" },
      { title: "Snap the receipt, then save", text: "Tap the receipt box to take a photo or choose a file. When it says Ready, tap Save expense.", shot: "expenses-4" },
      { title: "Check for missing receipts", text: "Tap Missing receipt to see only the expenses without one. Tap an expense to add the photo.", shot: "expenses-5" },
      { title: "On a computer", text: "See the seller, category, payment and receipt side by side.", shot: "expenses-wide", wide: true, extra: true },
    ],
    goodToKnow: [
      "One item over $2,500 that lasts more than a year goes on Equipment. Paid help goes on Labor.",
      "If a seller gives you money back, add an expense and change Type to Refund from seller. For anything unusual, pick Other and type your own name for it.",
      "Photos and PDFs can be up to 4 MB. Big phone photos are made smaller for you.",
    ],
  },
  {
    key: "mileage",
    title: "Mileage",
    icon: "mileage",
    short: "Log business trips for the tax deduction",
    what: "Every business mile can lower your taxes. Log the trip and the app works out the deduction using the IRS rate for that date.",
    when: "After each delivery day, supply run or bank trip.",
    open: { href: "/mileage", label: "Open Mileage" },
    steps: [
      { title: "Open Mileage and tap Add trip", text: "Find Mileage under More, or tap the green + and pick Trip.", shot: "mileage-1" },
      { title: "Fill in the trip, then save", text: "Type where you went, why, and the miles for the whole round trip. From is already set to Farm.", shot: "mileage-2" },
      { title: "See your miles and deduction", text: "The top shows your total miles and what they are worth as a deduction. Each trip shows its own.", shot: "mileage-3" },
      { title: "Update the IRS rate", text: "At the bottom of the Mileage page, open IRS mileage rates. When the IRS announces a new rate, add it with the date it starts. Older trips keep the old rate.", shot: "mileage-4" },
      { title: "On a computer", text: "The same log in a table. Download Excel gives you a copy for your records.", shot: "mileage-wide", wide: true, extra: true },
    ],
    goodToKnow: [
      "Your CPA uses either this mileage log or your actual truck costs, not both. Keep recording fuel and repairs too, so they can choose.",
      "The 2027 rate is a placeholder until the IRS publishes it.",
    ],
  },
  {
    key: "equipment",
    title: "Equipment",
    icon: "equipment",
    short: "Big purchases over $2,500",
    what: "Things that last more than a year and cost over $2,500, such as a cooler, tiller, greenhouse or truck. They are kept apart from everyday expenses because the tax rules are different.",
    when: "When you buy or sell a big item.",
    open: { href: "/equipment", label: "Open Equipment" },
    steps: [
      { title: "Open Equipment and tap Add equipment", text: "Find Equipment under More.", shot: "equipment-1" },
      { title: "Fill in the item, date and cost", text: "Add the seller, how you paid, and whether it was new or used.", shot: "equipment-2" },
      { title: "Attach the receipt, then save", text: "Take a photo of the receipt or attach the PDF. Your CPA will ask for this one.", shot: "equipment-3" },
      { title: "When you sell or retire it", text: "Tap the item, fill in the date and what you sold it for, then save.", shot: "equipment-4" },
    ],
    goodToKnow: [
      "Equipment is not taken out of your monthly profit. Your CPA decides how to deduct it.",
      "Record it here only. If you also add it to Expenses, it counts twice.",
    ],
  },
  {
    key: "labor",
    title: "Labor",
    icon: "labor",
    short: "Pay for help, W-9s and 1099s",
    what: "Record what you pay people who help on the farm. The app adds up each person's total and tells you who needs a 1099 at the end of the year.",
    when: "Each time you pay someone.",
    open: { href: "/labor", label: "Open Labor" },
    steps: [
      { title: "Add the person once", text: "Open Labor under More and tap Add worker.", shot: "labor-1" },
      { title: "Keep their W-9", text: "Enter their name and contact, and attach a photo of their signed W-9. It is the IRS form with their name and tax ID, so get it before the first payment.", shot: "labor-2" },
      { title: "Record each payment", text: "Tap Add payment. Pick the worker, say what they did, enter the amount, then save.", shot: "labor-3" },
      { title: "See who needs a 1099", text: "Each worker shows their total for the year and whether they need a 1099 by January 31.", shot: "labor-4" },
    ],
    goodToKnow: [
      "Record paid help here only, not on Expenses.",
      "The 1099 limit is set to $2,000 a year. Your CPA confirms it, and you can change it at the bottom of the Labor page.",
    ],
  },
  {
    key: "customers",
    title: "Customers",
    icon: "customers",
    short: "Restaurants, payment terms and paperwork",
    what: "One entry for each restaurant or regular buyer. It holds their contact, how they pay, their delivery day, and the paperwork you need from each other.",
    when: "When you get a new buyer, or something about one changes.",
    open: { href: "/customers", label: "Open Customers" },
    steps: [
      { title: "Open Customers and tap Add customer", text: "Find Customers under More.", shot: "customers-1" },
      { title: "Enter their name and contact", text: "Only the name is required. Customer email is where invoices and payment reminders go.", shot: "customers-2" },
      { title: "Set how they pay", text: "Payment terms set the due date on every invoice. Paid on delivery means cash or check at the door. Net 30 means due 30 days after the invoice.", shot: "customers-3" },
      { title: "Work through the new-buyer paperwork", text: "Restaurants often need a supplier form, your W-9 and sometimes an insurance certificate before they can pay you. Mark each one as you send it. The text under each question explains what the form is.", shot: "customers-4" },
      { title: "Save their ST-5 certificate", text: "An ST-5 is Georgia's resale certificate. A restaurant fills it in and gives it to you, and it is your proof for not charging them sales tax. Attach a photo, then save.", shot: "customers-5" },
      { title: "See what is still missing", text: "The list shows each customer's sales, what they owe, and any setup left to do. A red row is a restaurant with no ST-5 on file.", shot: "customers-6" },
      { title: "On a computer", text: "Every customer's terms, setup and balance in one table.", shot: "customers-wide", wide: true, extra: true },
    ],
    goodToKnow: [
      "You can also add a new customer, or change one, while you record a sale.",
      "Use Notes for the small things, such as which door to use or that they prefer texts.",
    ],
  },
  {
    key: "prices",
    title: "Prices & inventory",
    icon: "prices",
    short: "What you sell, what you charge, and how many are left",
    what: "Everything you sell in one list: the price, and how many you have left. Pick an item on a sale and the price fills itself in, and the amount you sold comes off the stock.",
    when: "After each harvest, and when a price changes.",
    open: { href: "/prices", label: "Open Prices & inventory" },
    steps: [
      { title: "Open Prices & inventory and tap Add item", text: "Find it under More.", shot: "prices-1" },
      { title: "Enter the price and how many you have", text: "The unit is how you sell it: lb, bunch, each or box. Type how many you have now in that same unit.", shot: "prices-2" },
      { title: "Choose when to be told it is running low", text: "Type a number in Tell me when this many are left. Each item has its own. Leave it empty to be told only when none are left. Then save.", shot: "prices-alert" },
      { title: "After a harvest, tap Update stock", text: "Type what you picked next to each item and save. It goes on top of what is left. Count again replaces the number, for when you count the cooler. Set alerts changes the low numbers for many items at once.", shot: "prices-stock" },
      { title: "Pick the item when you add a sale", text: "The form shows how many will be left. Once you save the sale, that amount is off your stock. Change or delete the sale and the stock corrects itself.", shot: "prices-4" },
      { title: "See what is left", text: "Each item shows its price and its stock. Tap one to change the price, the count or the alert. New sales use the new price.", shot: "prices-3" },
      { title: "The bell tells you when something is low", text: "Items at or under their number are listed under Running low. They leave the list once you add a harvest or count again.", shot: "prices-bell" },
    ],
    goodToKnow: [
      "Only items added to a sale come off the stock. If you skip the items and just type what was sold, nothing is taken off.",
      "Sell in the same unit you count in. If you count by the lb and sell a case, the sale form warns you and nothing is taken off.",
      "The app never stops you from saving a sale. If you sell more than you counted, it tells you to count again.",
      "Produce delivered before the day you counted is not taken off, because it was already gone.",
      "A credit for poor quality does not put anything back in stock. Threw something away? Tap Update stock, then Count again.",
      "You can still type a different price on one sale without changing the list.",
      "Only people who can sign in see this list. Chefs and other growers can't.",
    ],
  },
  {
    key: "salesTax",
    title: "Sales tax",
    icon: "salesTax",
    short: "Georgia sales tax, if you need to file",
    what: "The app splits your sales into taxable and not taxable, so the numbers for a Georgia return are ready. You only need this page if your CPA tells you to register.",
    when: "When a return is due, usually the 20th of the month after the period.",
    open: { href: "/sales-tax", label: "Open Sales tax" },
    steps: [
      { title: "Set how often you file", text: "In Settings, choose monthly, quarterly or annual once Georgia tells you. Until then, leave it on Not registered.", shot: "salesTax-1" },
      { title: "Read the totals", text: "Each period shows all sales, taxable sales, resale or exempt sales, tax collected, and the date the return is due.", shot: "salesTax-2", wide: true },
      { title: "After you file, write it down", text: "Enter the date you filed, what you paid and the confirmation number, then tap Save. This page keeps the record. You still file the return on the Georgia Tax Center website.", shot: "salesTax-3", wide: true },
    ],
    goodToKnow: [
      "These totals come from the Taxable sale? choice on each sale, so pick it every time.",
      "On your phone, slide the table sideways to see the rest.",
    ],
  },
  {
    key: "deadlines",
    title: "Tax deadlines",
    icon: "deadlines",
    short: "What is due, and when",
    what: "Your tax and filing dates in one list, with who handles each one. Anything due in the next 30 days turns red and also shows under the bell.",
    when: "Look at it once a month.",
    open: { href: "/deadlines", label: "Open Deadlines" },
    steps: [
      { title: "Open Deadlines", text: "Find it under More. The dates are in order, and red means it is due soon or late.", shot: "deadlines-1" },
      { title: "Mark one done", text: "Change its status to Done and tap Save. If your CPA says it does not apply to you, pick Not needed.", shot: "deadlines-2" },
      { title: "Add your own", text: "Tap Add deadline for anything else you need to remember, such as an insurance renewal.", shot: "deadlines-3" },
    ],
    goodToKnow: [
      "Go through this list with your CPA once. They confirm which dates apply to you.",
      "The app reminds you. It does not file or pay anything for you.",
    ],
  },
  {
    key: "cpa",
    title: "CPA packet",
    icon: "cpa",
    short: "Your whole year, ready for your CPA",
    what: "Everything your CPA needs in one place: your totals lined up with the farm tax form (Schedule F), an Excel file, and all your receipts.",
    when: "In January, for the year that just ended.",
    open: { href: "/cpa", label: "Open CPA packet" },
    steps: [
      { title: "Add your CPA's details", text: "Open CPA packet under More, then tap Your CPA. Their name and email are filled in for you when you send the packet.", shot: "cpa-1" },
      { title: "Fix anything on the yellow list", text: "If something is missing, such as a receipt or a category, it is listed here. Fix those first.", shot: "cpa-2" },
      { title: "Check your totals", text: "Look over income, expenses and profit. Every line shows where it goes on the tax form.", shot: "cpa-3" },
      { title: "Tick off the documents", text: "The checklist has the papers that are not in the app, such as bank statements. Set each one to Included when you have it, then tap Save.", shot: "cpa-4" },
      { title: "Send it", text: "Tap Email packet to CPA to send the Excel file and the receipts. You can also download them with the two buttons at the top.", shot: "cpa-5" },
      { title: "On a computer", text: "The full summary, laid out for a review with your CPA.", shot: "cpa-wide", wide: true, extra: true },
    ],
    goodToKnow: [
      "Check the year at the top. In January you want last year.",
      "Go over the packet with your CPA before they file. Some numbers, such as equipment, are theirs to decide.",
    ],
  },
  {
    key: "settings",
    title: "Settings",
    icon: "settings",
    short: "Business details, tax rates, sign-in and theme",
    what: "Your business details, your CPA's contact, the tax rates the app uses, how the app looks, and who can sign in.",
    when: "Once at the start, then when something changes.",
    open: { href: "/settings", label: "Open Settings" },
    steps: [
      { title: "Fill in your business details", text: "Your business address, phone and email. Your EIN and GATE card number go here too.", shot: "settings-1" },
      { title: "Add your CPA", text: "Their name and email fill in the CPA packet for you.", shot: "settings-2" },
      { title: "Check the rates with your CPA", text: "The app uses these for the tax set-aside and the 1099 limit. They are starting guesses until your CPA confirms them. Tap Save business info when you are done.", shot: "settings-3" },
      { title: "Set your password and recovery code", text: "Change the password you were given to your own. Then make a recovery code and keep it somewhere safe, in case you forget the password.", shot: "settings-4" },
      { title: "Turn on two-step sign-in", text: "This keeps people out even if they learn your password. Scroll to Two-step sign-in, type your password and tap Set it up.", shot: "settings-twostep-1" },
      { title: "Connect your authenticator app", text: "Google Authenticator is free in your phone's app store. Tap Open my authenticator app and it adds Abundant Harvest. On a computer, scan the picture with your phone instead. Type the 6-digit code it shows, then tap Turn it on.", shot: "settings-twostep-2" },
      { title: "Save your backup codes", text: "They show only once. Each one signs you in one time if you don't have your phone. Write them down or print them, and keep them away from your phone.", shot: "settings-twostep-3" },
      { title: "Choose light or dark", text: "At the top of Settings, tap Light or Dark. It changes right away and is remembered on that phone or computer.", shot: "settings-5" },
      { title: "Invite someone you trust", text: "Tap Make an invite code and give it to them. On the sign-in page they tap New here, type the code and choose their own password. A code works once, for 7 days.", shot: "settings-6" },
    ],
    goodToKnow: [
      "For bank accounts and cards, enter only the last 4 digits.",
      "Two kinds of codes: the recovery code is for a forgotten password. Backup codes are for signing in without your phone.",
      "Got a new phone? In Settings, under Two-step sign-in, tap I have a new phone, or lost mine. It connects the new phone and signs out your other devices.",
      "Everyone who can sign in sees and changes the same books as you. Whatever they add, change or remove shows in your notifications and in the History.",
      "Nobody else can remove your login. You can remove theirs any time, under People who can sign in.",
      "Open first-time setup, at the top of Settings, takes you through the basics again.",
    ],
  },
];

export const findTopic = (key: string) => PLAYBOOK.find((t) => t.key === key);
