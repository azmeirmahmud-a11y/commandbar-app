// Everything you may want to change before (and after) launch is here.
window.SITE = {
  // Shown on the home page and at checkout. Keep these the same as in your payment links.
  price: {
    USD: { was: "$5", now: "$3" },
    MYR: { was: "RM20", now: "RM12" }
  },

  // Paste your payment links here. While one is empty, checkout says payments are not open yet.
  pay: {
    USD: "",   // for example your Creem checkout link
    MYR: ""    // for example your HitPay or toyyibPay link
  },
  methods: {
    USD: "Cards from anywhere",
    MYR: "FPX online banking, DuitNow QR and cards"
  },

  // Where each version is downloaded. While one is empty, its buttons say "Coming soon".
  // Mac, when ready: https://github.com/azmeirmahmud-a11y/commandbar-app/releases/latest/download/CommandBar.dmg
  release: { mac: "", windows: "" },

  download: "",   // address of CommandBar.dmg, shown on the thank-you page
  email: ""      // where customers can reach you
};
