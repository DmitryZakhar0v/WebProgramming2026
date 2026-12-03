const landscapes = [
  { src: 'images/embankment.jpg', alt: 'Осенняя набережная и пешеходный мост' },
  { src: 'images/mountain-lake.jpg', alt: 'Горное озеро в утреннем тумане' },
  { src: 'images/pine-trail.jpg', alt: 'Тропинка в сосновом лесу' }
];

const landscape = document.getElementById('landscape');
const position = document.getElementById('slide-position');
let currentIndex = 0;

function showSlide(step) {
  const count = landscapes.length;
  currentIndex = (currentIndex + step + count) % count;

  const slide = landscapes[currentIndex];
  landscape.setAttribute('src', slide.src);
  landscape.alt = slide.alt;
  position.textContent = (currentIndex + 1) + ' / ' + count;
}

document.getElementById('previous-slide')
  .addEventListener('click', () => showSlide(-1));
document.getElementById('next-slide')
  .addEventListener('click', () => showSlide(1));
