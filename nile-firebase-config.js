/* Firebase settings for sign-in (project: nile-crafted-studio), shared by the home page and the storybook.
   These values identify the project to Google; they are not passwords.
   Where to find the two values to paste: Firebase console > Project settings >
   Your apps > nilecraftedstudio.com > "SDK setup and configuration" > Config.
   Until both are pasted in, nobody is asked to sign in and feedback goes by email or text. */
window.NILE_FIREBASE = {
  apiKey: "PASTE apiKey HERE",
  authDomain: "nile-crafted-studio.firebaseapp.com",
  projectId: "nile-crafted-studio",
  appId: "PASTE appId HERE"
};
/* The soft opening (nile-welcome.js). The home page, shop and order forms never need a sign-in. The storybook's later chapters
   (storybook.js) and the wedding date planner (nile-members.js) do, for as long as the two values above are filled in. */
window.NILE_OPENING = {
  until: "2027-02-01T00:00:00-05:00",   // after this, the invitation and the feedback band retire on their own
  apple: true,                          // false hides the Apple button (while only Google is switched on)
  from: "2027-01-01T00:00:00-05:00",
  door: "2026-12-31T18:00:00-05:00",    // from this moment the real cut opens the site to everyone; earlier ones are rehearsals
  key: "75f44c0c806bb939215ad4df68bca62b702cd5306aa845f54b3f89d44efdf6cc"
};
