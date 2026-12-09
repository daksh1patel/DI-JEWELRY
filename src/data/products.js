const base = '/images/products'

const makeProducts = (category, folder, count, label) =>
  Array.from({ length: count }, (_, index) => {
    const number = index + 1
    const suffix = number === 1 && folder === 'bali' ? '' : ` ${number}`
    const fileNames = {
      bangles: ['Bangles.jpeg', 'Bangles 1.jpeg', 'Bangles 2.jpeg', 'Bangles 3.jpeg', 'Bangles 4.jpeg', 'Bangles 5.jpeg', 'Bangles 6.jpeg', 'Bangles 7.jpeg'],
      bali: ['Bali.jpeg', 'Bali 1.jpeg', 'Bali 2.jpeg', 'Bali 3.jpeg', 'Bali 4.jpeg'],
      rings: ['ring.jpeg', 'ring 1.jpeg', 'ring 2.jpeg', 'ring 3.jpeg', 'ring 4.jpeg', 'ring 5.jpeg', 'ring 6.jpeg', 'ring 7.jpeg', 'ring 8.jpeg'],
      earrings: ['Earrings.jpeg', 'Earrings 1.jpeg', 'Earrings 2.jpeg', 'Earrings 3.jpeg', 'Earrings 4.jpeg'],
      bracelets: ['Bracelet.jpeg', 'Bracelet 1.jpeg', 'Bracelet 2.jpeg', 'Bracelet 3.jpeg', 'Bracelet 4.jpeg'],
    }

    return {
      id: `${folder}-${number}`,
      name: `${label} Design ${String(number).padStart(2, '0')}`,
      category,
      image: `${base}/${folder}/${encodeURI(fileNames[folder][index])}`,
    }
  })

export const products = [
  ...makeProducts('Bangles', 'bangles', 8, 'Bangles'),
  ...makeProducts('Bali', 'bali', 5, 'Bali'),
  ...makeProducts('Rings', 'rings', 9, 'Ring'),
  ...makeProducts('Earrings', 'earrings', 5, 'Earrings'),
  ...makeProducts('Bracelets', 'bracelets', 5, 'Bracelet'),
]

export const categories = ['All Collections', 'Bangles', 'Bali', 'Rings', 'Earrings', 'Bracelets']
