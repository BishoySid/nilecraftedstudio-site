/* Firebase settings for sign-in (project: nile-crafted-studio), shared by the home page and the storybook.
   These values identify the project to Google; they are not passwords.
   They come from Firebase console > Project settings > Your apps > nilecraftedstudio.com > Config.
   With apiKey or appId empty, nobody is asked to sign in. */
window.NILE_FIREBASE = {
  apiKey: "AIzaSyApZvVfcervP3ay6g4PfnUyT82-JnTM5YY",
  authDomain: "nile-crafted-studio.firebaseapp.com",
  projectId: "nile-crafted-studio",
  appId: "1:557986122676:web:d58f3efec138ec203480e1",
  checkKey: "6LfIL1UuAAAAAJEuYNWiAgNPVk1l9UKfigylHDb3" // public reCAPTCHA key for App Check; empty it to switch the check off (stop enforcing it in Firebase first)
};
/* The soft opening (nile-welcome.js). Signing in is always optional. */
window.NILE_OPENING = {
  until: "2027-02-01T00:00:00-05:00",   // after this, the invitation and the feedback band retire on their own
  apple: true,                          // false hides the Apple button (Apple sign-in needs the paid Apple developer membership)
  from: "2027-01-01T00:00:00-05:00",
  door: "2026-12-31T18:00:00-05:00",    // from this moment the real cut opens the site to everyone; earlier ones are rehearsals
  key: "75f44c0c806bb939215ad4df68bca62b702cd5306aa845f54b3f89d44efdf6cc"
};
