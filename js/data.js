/* =========================================================================
   Moria Bookshop — seed catalog
   -------------------------------------------------------------------------
   Titles, authors and prices for the four "new arrivals" come from the
   original site. The remaining books are mapped to the cover images already
   in img/swiper/ so every cover matches the book it is sold as.
   All images are local. No hot-linking.
   ========================================================================= */

const GENRES = [
  'Epic Fantasy',
  'Grimdark',
  'Dark Fantasy',
  'Adventure',
  'Science Fantasy',
  'Mythic'
];

const BOOKS = [
  {
    id: 'empires-ruin',
    title: "The Empire's Ruin",
    author: 'Brian Staveley',
    price: 26.81,
    genre: 'Epic Fantasy',
    cover: 'img/new-arr/new1.jpg',
    shelf: 'new',
    blurb:
      'The Annurian Empire is failing. A disgraced soldier, a monk with a talent for lying and a historian chasing a rumour are sent beyond the map to find the one thing that might hold it together.'
  },
  {
    id: 'priory-orange-tree',
    title: 'The Priory of the Orange Tree',
    author: 'Samantha Shannon',
    price: 31.26,
    genre: 'Epic Fantasy',
    cover: 'img/new-arr/new2.jpg',
    shelf: 'new',
    blurb:
      'A queen without an heir. A mage hiding in plain sight inside her court. An eastern dragonrider who has sworn to kill everything her people worship. The Nameless One is stirring, and the world is not ready.'
  },
  {
    id: 'fools-hope',
    title: "A Fool's Hope",
    author: 'Mike Shackle',
    price: 17.8,
    genre: 'Grimdark',
    cover: 'img/new-arr/new3.jpg',
    shelf: 'new',
    blurb:
      'The invasion succeeded. What is left of the resistance is a handful of the wounded, the elderly and the barely trained, holding one last valley against an army that has never lost.'
  },
  {
    id: 'shadow-of-the-gods',
    title: 'The Shadow of the Gods',
    author: 'John Gwynne',
    price: 15.55,
    genre: 'Epic Fantasy',
    cover: 'img/new-arr/new4.jpg',
    shelf: 'new',
    blurb:
      'The gods tore each other apart and left their bones in the earth. Now their blood runs in the veins of the living, and three outcasts in a frozen Norse-flavoured land are about to find out what that costs.'
  },
  {
    id: 'assassins-apprentice',
    title: "Assassin's Apprentice",
    author: 'Robin Hobb',
    price: 22.4,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/1.jpg',
    shelf: 'bestseller',
    blurb:
      'A royal bastard is taken into the keep at Buckkeep and quietly trained to kill for the crown. He also has the Wit, an old magic the court would hang him for.'
  },
  {
    id: 'the-blade-itself',
    title: 'The Blade Itself',
    author: 'Joe Abercrombie',
    price: 19.99,
    genre: 'Grimdark',
    cover: 'img/swiper/2.jpg',
    blurb:
      'A crippled torturer, a vain young nobleman and a barbarian with a bad reputation are dragged into the same war by a wizard who tells none of them the truth.'
  },
  {
    id: 'red-rising',
    title: 'Red Rising',
    author: 'Pierce Brown',
    price: 18.25,
    genre: 'Science Fantasy',
    cover: 'img/swiper/3.jpg',
    blurb:
      'Darrow mines helium-3 beneath the surface of Mars so that humanity might one day live there. Then he climbs to the surface and discovers it has been a garden city for generations.'
  },
  {
    id: 'sword-of-kaigen',
    title: 'The Sword of Kaigen',
    author: 'M. L. Wang',
    price: 21.1,
    genre: 'Mythic',
    cover: 'img/swiper/4.jpg',
    blurb:
      'In a mountain village whose warriors can freeze the air into blades, a mother and her son learn that the empire they have bled for has been lying to them for a very long time.'
  },
  {
    id: 'gardens-of-the-moon',
    title: 'Gardens of the Moon',
    author: 'Steven Erikson',
    price: 24.6,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/5.jpg',
    blurb:
      'The Malazan Empire is overextended and its soldiers know it. Gods walk among the siege lines, a floating fortress hangs over the city, and nobody is telling the infantry anything.'
  },
  {
    id: 'paternus',
    title: 'Paternus',
    author: 'Dyrk Ashton',
    price: 16.4,
    genre: 'Mythic',
    cover: 'img/swiper/6.jpg',
    blurb:
      'Every myth humanity has ever told was reporting. They are all still here, they are all still fighting, and the war restarts today in an ordinary hospital.'
  },
  {
    id: 'lord-of-the-rings',
    title: 'The Lord of the Rings',
    author: 'J. R. R. Tolkien',
    price: 34.99,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/7.jpg',
    shelf: 'bestseller',
    blurb:
      'One ring, one very long walk, and the mines of Moria along the way. The book this shop is named after, and still the best argument for reading fantasy at all.'
  },
  {
    id: 'rage-of-dragons',
    title: 'The Rage of Dragons',
    author: 'Evan Winter',
    price: 20.75,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/8.jpg',
    blurb:
      'One woman in generations can call a dragon. One man in generations is born to fight like a god. Tau is neither, so he decides to train himself into something worse.'
  },
  {
    id: 'we-are-the-dead',
    title: 'We Are the Dead',
    author: 'Mike Shackle',
    price: 18.9,
    genre: 'Grimdark',
    cover: 'img/swiper/9.jpg',
    blurb:
      'The heroes lost in a single night. What follows is occupation, collaboration and a resistance made of people who were never meant to carry a sword.'
  },
  {
    id: 'name-of-the-wind',
    title: 'The Name of the Wind',
    author: 'Patrick Rothfuss',
    price: 23.5,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/11.jpg',
    shelf: 'bestseller',
    blurb:
      'An innkeeper with a false name tells a scribe how he became the most notorious magician of his age. He is a reliable narrator about almost nothing.'
  },
  {
    id: 'hunger-of-the-gods',
    title: 'The Hunger of the Gods',
    author: 'John Gwynne',
    price: 27.3,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/12.jpg',
    blurb:
      'Lik-Rifa is out of her cage and the dragon-god is hungry. Across Vigrid the war-bands are choosing sides, and the wrong side is most of them.'
  },
  {
    id: 'prince-of-thorns',
    title: 'Prince of Thorns',
    author: 'Mark Lawrence',
    price: 15.95,
    genre: 'Grimdark',
    cover: 'img/swiper/13.jpg',
    blurb:
      'Jorg Ancrath is thirteen, leads a company of killers, and intends to take back his father’s kingdom. He is not the hero and the book never pretends otherwise.'
  },
  {
    id: 'emperors-blades',
    title: "The Emperor's Blades",
    author: 'Brian Staveley',
    price: 19.4,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/14.jpg',
    blurb:
      'The emperor is murdered. His three children are scattered across the empire in training none of them chose, and each has to work out who did it before the killers reach them.'
  },
  {
    id: 'grey-bastards',
    title: 'The Grey Bastards',
    author: 'Jonathan French',
    price: 17.25,
    genre: 'Grimdark',
    cover: 'img/swiper/15.jpg',
    blurb:
      'Half-orcs riding war-pigs patrol the badlands between two nations that both despise them. Jackal wants to run the hoof. First he has to survive his own brotherhood.'
  },
  {
    id: 'kings-of-the-wyld',
    title: 'Kings of the Wyld',
    author: 'Nicholas Eames',
    price: 20.1,
    genre: 'Adventure',
    cover: 'img/swiper/16.jpg',
    shelf: 'bestseller',
    blurb:
      'The greatest mercenary band of their generation got old, got fat and got jobs. Now Clay Cooper has to get the band back together for one genuinely terrible idea.'
  },
  {
    id: 'dragon-mage',
    title: 'Dragon Mage',
    author: 'M. L. Spencer',
    price: 22.85,
    genre: 'Adventure',
    cover: 'img/swiper/17.jpg',
    blurb:
      'Aram cannot read, cannot hold a conversation and cannot stop seeing the patterns in everything. It turns out that last one makes him the most dangerous mage alive.'
  },
  {
    id: 'dreams-of-the-dying',
    title: 'Dreams of the Dying',
    author: 'Nicolas Lietzau',
    price: 25.4,
    genre: 'Dark Fantasy',
    cover: 'img/swiper/18.jpg',
    blurb:
      'A mercenary haunted by what he did in the war takes a contract on a tropical island where the sickness is spreading through dreams rather than bodies.'
  },
  {
    id: 'game-of-thrones',
    title: 'A Game of Thrones',
    author: 'George R. R. Martin',
    price: 29.99,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/19.jpg',
    shelf: 'bestseller',
    blurb:
      'Summer is ending. Nine noble houses circle a throne that none of them can hold, while the thing they should actually be worried about walks south of the Wall.'
  },
  {
    id: 'mistborn-final-empire',
    title: 'Mistborn: The Final Empire',
    author: 'Brandon Sanderson',
    price: 21.99,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/20.jpg',
    shelf: 'bestseller',
    blurb:
      'The prophesied hero failed a thousand years ago and the Dark Lord won. Now a street thief with impossible powers is going to rob him.'
  },
  {
    id: 'way-of-kings',
    title: 'The Way of Kings',
    author: 'Brandon Sanderson',
    price: 28.5,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/21.jpg',
    shelf: 'bestseller',
    blurb:
      'On a world scoured by storms that strip the rock bare, a slave, a scholar and a general are each handed a piece of the same enormous secret.'
  },
  {
    id: 'gideon-the-ninth',
    title: 'Gideon the Ninth',
    author: 'Tamsyn Muir',
    price: 19.2,
    genre: 'Dark Fantasy',
    cover: 'img/swiper/22.jpg',
    blurb:
      'Necromancers in space, a haunted house full of locked puzzles, and a swordswoman who would rather be anywhere else. Lesbian necromancers, dirty magazines, one very long grudge.'
  },
  {
    id: 'black-prism',
    title: 'The Black Prism',
    author: 'Brent Weeks',
    price: 20.6,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/23.jpg',
    blurb:
      'Gavin Guile can turn light into solid matter and has five years left to live. He also has a son nobody knew about, on the wrong side of a brewing war.'
  },
  {
    id: 'jade-city',
    title: 'Jade City',
    author: 'Fonda Lee',
    price: 23.15,
    genre: 'Mythic',
    cover: 'img/swiper/24.jpg',
    blurb:
      'Jade grants power to the clans trained to wear it. On the island of Kekon, one family runs the trade, and a new drug is about to let anyone else wear it too.'
  },
  {
    id: 'eye-of-the-world',
    title: 'The Eye of the World',
    author: 'Robert Jordan',
    price: 26.4,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/25.jpg',
    shelf: 'bestseller',
    blurb:
      'Three young men leave a village that has never mattered, chased by things out of stories, because one of them is going to break the world or save it.'
  },
  {
    id: 'well-of-ascension',
    title: 'The Well of Ascension',
    author: 'Brandon Sanderson',
    price: 22.3,
    genre: 'Epic Fantasy',
    cover: 'img/swiper/27.jpg',
    blurb:
      'Winning was the easy part. Now there are three armies outside the walls, the mists are killing people, and someone has to actually govern.'
  }
];

/* Hero gateway images — local files from slider/ */
const HERO_SLIDES = [
  {
    src: 'slider/Heroes_Cover-wrap.webp',
    alt: 'Painted fantasy battle scene beneath a stormy sky'
  },
  {
    src: 'slider/1401668.jpg',
    alt: 'A lone traveller on a mountain road at dusk'
  },
  {
    src: 'slider/6169945.jpg',
    alt: 'A castle above a misted valley'
  },
  {
    src: 'slider/Stunning-Original-Art.webp',
    alt: 'Original fantasy artwork of a distant walled city'
  },
  {
    src: 'slider/5625161.jpg',
    alt: 'Firelit cavern hall carved from stone'
  }
];
