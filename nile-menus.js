/*!
 * Nile Crafted Studio - what each order menu offers (January 1, 2027).
 * One menu per card on the home page. nile-quote.js draws the form from this list; nile-mock3d.js draws the 3D pieces.
 *
 * To change a menu, edit MENUS. To change a piece (its colors, where the words can go, its questions), edit PIECES.
 *   colors: [name, color on screen]; place: where the words go; style: one extra question; l1 / l2: [label, example]
 *   ink: the lettering color it starts with. No prices here: everything is quoted with the design preview.
 */
(function () {
  'use strict';
  var WHITE = ['White', '#ffffff'], CREAM = ['Cream', '#efe3cf'], BLUSH = ['Blush', '#f0c9c2'], PINK = ['Pink', '#d8326a'], RED = ['Red', '#b3242f'], NAVY = ['Navy', '#26324d'],
    BLUE = ['Light blue', '#a9c8e2'], LILAC = ['Lilac', '#cdb5dd'], GRAY = ['Gray', '#b3b1b0'], BLACK = ['Black', '#26221f'], SAGE = ['Sage', '#a9b79a'], YELLOW = ['Yellow', '#edc45a'];
  var NAME = ['Name or initials', 'e.g. Julia'], SHIRTS = [WHITE, CREAM, BLUSH, LILAC, BLUE, GRAY, NAVY, BLACK];

  var PIECES = {
    tee: { name: 'T-shirt', one: 'T-shirt', colors: SHIRTS, place: ['Front center', 'Small chest design', 'Back', 'Front and back'], l1: ['Name or wording', 'e.g. Joanna'], l2: ['Number or second line', 'e.g. 9 or Class of 2027'] },
    sweat: { name: 'Sweatshirt', one: 'sweatshirt', flat: 'Crewneck', colors: [CREAM, WHITE, BLUSH, SAGE, GRAY, NAVY, BLACK], place: ['Front center', 'Small chest design', 'Back', 'Front and back'], l1: ['Name or wording', 'e.g. Mama'], l2: ['Second line', 'e.g. Est. 2027'] },
    robe: { name: 'Robe', one: 'robe', colors: [BLUSH, WHITE, CREAM, SAGE, LILAC, NAVY, BLACK], place: ['Back', 'Small chest design'], l1: ['Name or role', 'e.g. Maid of Honor'], l2: ['Second line', 'e.g. Sarah'] },
    mug: { name: 'Mug', one: 'mug', flat: 'Mug', colors: [WHITE, CREAM, BLUSH, BLUE, BLACK], place: ['One side', 'Both sides'], l1: NAME, l2: ['Date or second line', 'e.g. Best Dad Ever'] },
    bottle: { name: 'Tumbler or bottle', one: 'bottle', flat: 'Mug', colors: [WHITE, LILAC, YELLOW, BLUSH, BLUE, SAGE, BLACK], place: ['Down the side', 'Across the front'], ink: 'Gold', l1: NAME, l2: ['Second line', 'e.g. Bridesmaid'] },
    glass: { name: 'Wine glass', one: 'glass', flat: 'Mug', colors: [], ink: 'Gold', l1: ['Name or wording', 'e.g. Bride'], l2: ['Date or second line', 'e.g. 06.14.2027'] },
    bucket: { name: 'Name bucket', one: 'bucket', colors: [PINK, NAVY, RED, WHITE, LILAC, BLUE], style: ['What goes inside?', ['Just the bucket', 'Filled with gifts']], ink: 'White', l1: ['Name', 'e.g. Joseph'], l2: ['Second line', 'e.g. Happy Birthday'] },
    pouch: { name: 'Zip pouch', one: 'pouch', colors: [LILAC, NAVY, BLUSH, WHITE, BLACK], ink: 'White', l1: ['Name', 'e.g. Rola'], l2: ['Second line', 'e.g. Bride Squad'] },
    pillow: { name: 'Pillow cover', one: 'pillow', flat: 'Sign', colors: [CREAM, WHITE, BLUSH, SAGE, GRAY], ink: 'Espresso', l1: ['Name or wording', 'e.g. Home Sweet Home'], l2: ['Date or second line', 'e.g. The Smith Family'] },
    canvas: { name: 'Canvas to color', one: 'canvas', flat: 'Sign', colors: [], style: ['Drawing', ['With a drawing to color', 'Only the words']], ink: 'Black', l1: ['First line', 'e.g. Happy Birthday'], l2: ['Name', 'e.g. Julia'] },
    topper: { name: 'Cake topper', one: 'topper', flat: 'Sign', colors: [WHITE, BLUSH, BLUE, LILAC, SAGE], colorAsk: 'Your cake’s color', ink: 'Gold', inkAsk: 'Topper color', l1: ['Name', 'e.g. Julia'], l2: ['Age or second line', 'e.g. Fifty'] },
    centerpiece: { name: 'Centerpiece', one: 'centerpiece', flat: 'Sign', colors: [['Walnut', '#7a4a2c'], ['Light oak', '#c79a68'], ['White wash', '#e9e1d4']], colorAsk: 'Wood', style: ['Shape on top', ['Cross', 'Heart']], ink: 'White', l1: ['Wording', 'e.g. Julia’s Baptism'], l2: ['Date', 'e.g. 05.16.2027'] },
    cross: { name: 'Keepsake cross', one: 'cross', flat: 'Sign', colors: [['Amber', '#dca257'], WHITE, ['Rose', '#dba79c']], colorAsk: 'Resin color', style: ['What’s set inside?', ['Pressed flowers', 'Gold flakes', 'Nothing, just resin']], ink: 'Espresso', l1: ['Name', 'e.g. Marina'], l2: ['Date', 'e.g. 05.16.2027'] },
    box: { name: 'Gift box', one: 'box', flat: 'Sign', colors: [WHITE, CREAM, BLUSH, BLACK], style: ['Ribbon', ['Gold ribbon', 'Blush ribbon', 'White ribbon']], ink: 'Black', l1: ['Name on the lid', 'e.g. Cyrene'], l2: ['Second line', 'e.g. 1st Birthday'] },
    elephant: { name: 'Plush elephant', one: 'elephant', colors: [NAVY, BLUE, BLUSH, LILAC, WHITE], colorAsk: 'Inside of the ears', ink: 'White', l1: ['First ear: name', 'e.g. Mark'], l2: ['Second ear: age or date', 'e.g. One'] }
  };

  var MENUS = {
    'Bridal & Bridal Party Gifts': {
      tone: 'bridal', title: 'Gifts for your bridal party', sub: 'Pick a piece, add the names, and turn it around to see every side.', occasions: ['Wedding', 'Engagement', 'Bridal Shower', 'Bachelorette', 'Anniversary', 'Other'],
      pieces: ['robe', 'sweat', 'glass', 'bottle', 'pouch', 'box'], qty: ['How many?', 'e.g. 6'],
      asks: [['Who is it for?', ['Bride', 'Bridesmaids', 'Maid of honor', 'Mothers', 'Groom’s side', 'The couple']]], text: ['Wedding colors', 'e.g. sage and ivory'],
      notes: 'The names for each person, and the role if you’d like it on the piece.', over: { sweat: { l1: ['Wording', 'e.g. Bride Squad'] } }
    },
    'Events & Celebrations': {
      tone: 'party', label: 'Birthdays & Celebrations', title: 'Make their day', sub: 'Toppers, shirts and table pieces with their name on. Turn the preview to see every side.', occasions: ['Birthday', 'Baby Shower', 'New Baby', 'Baptism / Communion', 'Graduation', 'Anniversary', 'Eid', 'Holiday', 'Other'],
      pieces: ['topper', 'tee', 'centerpiece', 'canvas', 'bucket', 'elephant', 'box'], qty: ['How many pieces?', 'e.g. 1 or 25'],
      asks: [['Who are we celebrating?', ['A child', 'A baby', 'A teen', 'A grown-up', 'A couple']]], text: ['Party theme or colors', 'e.g. butterflies, pink and gold'],
      notes: 'Names for more pieces, the age, or a design you loved.'
    },
    'Personalized Apparel': {
      tone: 'apparel', title: 'Design something to wear', sub: 'Pick a shirt, its color and where the words go.', pieces: ['tee', 'sweat', 'robe'], qty: ['How many?', 'e.g. 4'],
      asks: [['Who will wear it?', ['Adults', 'Kids', 'Baby', 'The whole family']]], notes: 'Names for each shirt, or a design you loved.'
    },
    'Gifts & Keepsakes': {
      tone: 'gifts', title: 'A gift with their name on it', sub: 'Choose the gift, then see their name on it from every side.', pieces: ['mug', 'bottle', 'bucket', 'pouch', 'pillow', 'cross', 'box'], qty: ['How many?', 'e.g. 1'],
      asks: [['Who is it for?', ['Her', 'Him', 'Mom or Dad', 'A child', 'A teacher', 'A friend', 'A couple']]], text: ['Something they love', 'e.g. gardening, soccer, the beach'],
      notes: 'A little about them, or a design you loved.'
    },
    'Business & Group Orders': {
      tone: 'business', title: 'Your logo on every piece', sub: 'Add your logo to see it on the piece. It stays on your device until you attach it to your message.', occasions: ['Corporate Event', 'Graduation', 'Holiday', 'Memorial', 'Just Because', 'Other'],
      occasionAsk: 'Is it for an occasion?', pieces: ['tee', 'sweat', 'mug', 'bottle', 'box'], qty: ['How many pieces?', 'e.g. 25'], logoFirst: true, ghost: 'Your logo',
      asks: [['What is it for?', ['Staff', 'Client gifts', 'An event', 'A school or team', 'A fundraiser']], ['Names on them?', ['Same on every piece', 'A different name on each']]], text: ['Business or group name', 'e.g. Bright Smiles Dental'],
      notes: 'Your brand colors, sizes, or anything we should match.', over: { tee: { l1: ['Business name or wording', 'e.g. Bright Smiles'], l2: ['Second line', 'e.g. Staff'] }, sweat: { l1: ['Business name or wording', 'e.g. Bright Smiles'], l2: ['Second line', 'e.g. Staff'] }, mug: { l1: ['Business name or wording', 'e.g. Bright Smiles'], l2: ['Second line', 'e.g. Thank you'] }, bottle: { l1: ['Business name or wording', 'e.g. Bright Smiles'] }, box: { l1: ['Business name or wording', 'e.g. Bright Smiles'], l2: ['Second line', 'e.g. With thanks'] } }
    },
    'Something else': {
      tone: '', title: 'Start a custom order', sub: 'Choose the piece closest to your idea and tell us the rest below.', pieces: ['tee', 'mug', 'box', 'pillow', 'centerpiece'], qty: ['How many?', 'e.g. 1, 25, 120'], asks: [], notes: 'Describe your idea. Anything that helps us picture it.'
    }
  };

  // small line drawings for the piece buttons (24 x 24)
  var ICONS = {
    tee: '<path d="M8.5 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5.500-3a3.500 3.500 0 0 1-7 0z"/>',
    sweat: '<path d="M8.500 4 5 5.500 2.500 17l3 .8L7 12v8h10v-8l1.500 5.800 3-.8L19 5.500 15.500 4a3.500 3 0 0 1-7 0zM7 17.800h10"/>',
    robe: '<path d="M9 3 5 5 2.500 13l3.500 1 1-3v10h10V11l1 3 3.500-1L19 5l-4-2-3 8zM7 12.500h10M12 11v10"/>',
    mug: '<path d="M5 5h11v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM16 8h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2"/>',
    bottle: '<path d="M8 8h8v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM8.500 5h7v3h-7zM10 5c0-3 4-3 4 0"/>',
    glass: '<path d="M8 3h8l.8 5a4.800 4.800 0 0 1-9.600 0zM12 13v7M8.500 21h7M7.300 8h9.400"/>',
    bucket: '<path d="M4 7h16l-2.500 13h-11zM3 7h18M5 11h14M3.500 9.500c-2 .5-1.500 3 1 3M20.500 9.500c2 .5 1.500 3-1 3"/>',
    pouch: '<path d="M4 8h16l1 3-1 7H4l-1-7zM4 8l1-1.500h14L20 8M3.300 13h17.400M9 8v10M15 8v10"/>',
    pillow: '<path d="M4 4c5 1.500 11 1.500 16 0-1.500 5-1.500 11 0 16-5-1.500-11-1.500-16 0 1.500-5 1.500-11 0-16z"/>',
    canvas: '<path d="M5 5h14v10H5zM8 15l-2 6M16 15l2 6M12 15v5M12 5V3M9 11l2-2 1.500 1.500L14 9l2 3"/>',
    topper: '<path d="M5 21v-6a1.500 1.500 0 0 1 1.500-1.500h11A1.500 1.500 0 0 1 19 15v6M3 21h18M9 13.500V9M15 13.500V9M6 9h12M9 6.500c0-2 2-3 3-1 1-2 3-1 3 1"/>',
    centerpiece: '<path d="M5 16h14v5H5zM12 15V3M8.500 6.500h7"/><circle cx="8.500" cy="14" r="2"/><circle cx="15.500" cy="14" r="2"/>',
    cross: '<path d="M10 2.500h4l-.7 5.700L19 7.500v4l-5.700-.7L14.500 21.500h-5l1.200-10.700-5.700.7v-4l5.700.7z"/>',
    box: '<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7c-2-5-7-4-5-1 1 1 3 1 5 1zM12 7c2-5 7-4 5-1-1 1-3 1-5 1z"/>',
    elephant: '<circle cx="12" cy="10" r="4"/><ellipse cx="5" cy="9" rx="3" ry="4"/><ellipse cx="19" cy="9" rx="3" ry="4"/><path d="M12 11v5c0 1.500 2 1.500 2 0M8.500 13c-2 2-2 8 0 8h7c2 0 2-6 0-8"/>'
  };
  window.NileMenus = { menus: MENUS, pieces: PIECES, icons: ICONS, piece: function (menu, id) { var m = MENUS[menu], o = m && m.over && m.over[id]; return o ? Object.assign({}, PIECES[id], o) : PIECES[id]; } };
})();
