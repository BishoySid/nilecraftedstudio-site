/* nile-replies.js · ready-made replies for the studio desk (studio.html). Edit the words here.
   {name} and the other words in braces are filled in on the page. Keep prices out of this file: it is public. */
window.NILE_REPLIES = {
  fields: { name: 'Customer’s first name', piece: 'What they ordered', words: 'Names or words on it', colors: 'Colors', date: 'Date they need it', price: 'Price' },
  list: [
    { id: 'hello', title: 'Thank you for your request', use: 'The first reply to a new order.', subject: 'Your {piece} from Nile Crafted Studio',
      text: 'Hi {name},\n\nThank you for reaching out to Nile Crafted Studio. We’d love to make your {piece}.\n\nHere is what we have so far:\nWords: {words}\nColors: {colors}\nNeeded by: {date}\n\nIs everything right? If you have a photo or logo, just reply with it. Next, we’ll send you the price and a picture of the design to approve.\n\nWarmly,\n{me}' },
    { id: 'quote', title: 'The price', use: 'When you know what it will cost.', subject: 'The price for your {piece}',
      text: 'Hi {name},\n\nYour {piece} comes to {price}.\n\nYou can pay with Venmo or Zelle. Let us know which you prefer and we’ll send the details.\n\nEvery piece is made just for you, so all sales are final. You’ll see and approve the design before we make anything.\n\nWarmly,\n{me}' },
    { id: 'approve', title: 'Please approve your design', use: 'Attach the design picture. Start only after they reply “Approved”.', subject: 'Please approve your {piece} design',
      text: 'Hi {name},\n\nYour design is ready, and the picture is attached. Before we make it, please check:\n\n1. Spelling and capital letters: {words}\n2. Colors: {colors}\n3. Where the design sits, and its size\n4. The date you need it: {date}\n\nIf everything is right, reply “Approved” and we’ll start. If you’d like a change, tell us what to fix and we’ll send a new picture.\n\nWe make it exactly as shown, so please look closely at the spelling.\n\nWarmly,\n{me}' },
    { id: 'again', title: 'Changed design, please look again', use: 'After they ask for a change. Attach the new picture.', subject: 'Your updated {piece} design',
      text: 'Hi {name},\n\nWe made your change, and the new picture is attached.\n\nPlease check it once more. If it’s right, reply “Approved” and we’ll start making it.\n\nWarmly,\n{me}' },
    { id: 'started', title: 'Approved, we’re starting', use: 'Right after they approve.', subject: 'We’re making your {piece}',
      text: 'Hi {name},\n\nThank you for approving the design. We’re starting on your {piece} now, and we’ll write again when it’s ready.\n\nWarmly,\n{me}' },
    { id: 'ready', title: 'Your order is ready', use: 'When it’s finished.', subject: 'Your {piece} is ready',
      text: 'Hi {name},\n\nGood news: your {piece} is ready.\n\nWould you like to pick it up or have it sent? If you’re picking it up, tell us a day and time that suit you. If we’re sending it, please reply with your address.\n\nWarmly,\n{me}' },
    { id: 'date', title: 'We can’t make that date', use: 'When there isn’t enough time.', subject: 'About your date',
      text: 'Hi {name},\n\nThank you for thinking of us for your {piece}. We want to be honest: we can’t finish it well by {date}.\n\nIf your date can move, or if something simpler would work, tell us and we’ll gladly see what we can do.\n\nWarmly,\n{me}' },
    { id: 'quiet', title: 'A gentle follow-up', use: 'When they haven’t answered for a few days.', subject: 'Still thinking about your {piece}?',
      text: 'Hi {name},\n\nWe’re just checking in about your {piece}. If you still need it by {date}, reply when you can so we have enough time to make it.\n\nIf your plans changed, that’s perfectly fine.\n\nWarmly,\n{me}' },
    { id: 'thanks', title: 'Thank you, and a photo?', use: 'A few days after they receive it.', subject: 'Thank you from Nile Crafted Studio',
      text: 'Hi {name},\n\nThank you for letting us make your {piece}. We hope you love it.\n\nIf you have a photo of it, we’d be happy to see it. If you’re comfortable with us sharing it on our website or Instagram, just say so.\n\nWarmly,\n{me}' }
  ]
};
