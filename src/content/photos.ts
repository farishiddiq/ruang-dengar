// Pictures of the world around audio gear, from open collections. Shown in grayscale (an altered version; share-alike licences carry over).
export type Photo = { src: string; title: string; creator: string; license: string; licenseUrl: string; page: string }
export const PHOTOS: Photo[] = [
 {
  "src": "/img/chamber.jpg",
  "title": "Consumer Reports - product testing - headphones in anechoic chamber",
  "creator": "Consumer Reports",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
  "page": "https://commons.wikimedia.org/w/index.php?curid=48764103"
 },
 {
  "src": "/img/phonograph.jpg",
  "title": "Edison and phonograph edit2",
  "creator": "Levin C. Handy",
  "license": "public domain",
  "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
  "page": "https://commons.wikimedia.org/wiki/File:Edison_and_phonograph_edit2.jpg"
 },
 {
  "src": "/img/iem.jpg",
  "title": "InEarMonitors",
  "creator": "user:Julo",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
  "page": "https://commons.wikimedia.org/wiki/File:InEarMonitors.jpg"
 },
 {
  "src": "/img/driver.jpg",
  "title": "Goodmans Axiette 101 c",
  "creator": "Grebe",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Goodmans_Axiette_101_c.png"
 },
 {
  "src": "/img/amp.jpg",
  "title": "Hybrid-headphone-amplifier-Vincent-KHV111",
  "creator": "Adamantios",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
  "page": "https://commons.wikimedia.org/w/index.php?curid=2797813"
 },
 {
  "src": "/img/earphones.jpg",
  "title": "Earphones BW 2011-12-10 15-49-08",
  "creator": "Berthold Werner",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0",
  "page": "https://commons.wikimedia.org/wiki/File:Earphones_BW_2011-12-10_15-49-08.JPG"
 },
 {
  "src": "/img/mic.jpg",
  "title": "Vintage Astatic Silver Eagle Microphone (14763565067)",
  "creator": "Joe Haupt from USA",
  "license": "CC BY-SA 2.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0",
  "page": "https://commons.wikimedia.org/wiki/File:Vintage_Astatic_Silver_Eagle_Microphone_(14763565067).jpg"
 }
]
export const photo = (name: string) => PHOTOS.find(p => p.src === `/img/${name}.jpg`)!
