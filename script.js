document.addEventListener('DOMContentLoaded', () => {
  const triggers = document.querySelectorAll('.accordion-trigger');

  triggers.forEach(btn => {
    const panelId = btn.getAttribute('aria-controls');
    const panel = document.getElementById(panelId);

    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));

      // animate height
      if (!expanded) {
        panel.style.maxHeight = panel.scrollHeight + 'px';
      } else {
        panel.style.maxHeight = 0;
      }
    });

    // collapse to correct height on load (in case of SSR/open states)
    panel.style.maxHeight = 0;
  });
});




document.addEventListener('DOMContentLoaded', function() {
  const burgerMenu = document.querySelector('.burger-menu');
  const burgerNav = document.querySelector('.burger-nav');

  burgerMenu.addEventListener('click', function() {
    burgerNav.classList.toggle('active');
  });
});



document.addEventListener('DOMContentLoaded', () => {
  const overlay = document.getElementById('modal-overlay');
  const openers = document.querySelectorAll('.open-modal');
  const closeButtons = document.querySelectorAll('.close-modal');
  let activeModal = null;

  function openModalById(id){
    const modal = document.getElementById(id);
    if(!modal) return;
    activeModal = modal;
    modal.setAttribute('aria-hidden', 'false');
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    // focus close button for accessibility
    modal.querySelector('.close-modal')?.focus();
  }

  function closeModal(){
    if(!activeModal) return;
    activeModal.setAttribute('aria-hidden', 'true');
    overlay.hidden = true;
    document.body.style.overflow = '';
    activeModal = null;
  }

  openers.forEach(btn => {
    btn.addEventListener('click', () => openModalById(btn.dataset.modal));
  });

  closeButtons.forEach(btn => {
    btn.addEventListener('click', closeModal);
  });

  overlay.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape' && activeModal) closeModal();
  });
});



// const video = document.getElementById('explainerVideo');
// const playPauseBtn = document.getElementById('playPauseBtn');

// playPauseBtn.addEventListener('click', () => {
//     if (video.paused) {
//         video.play();
//         playPauseBtn.textContent = 'Pause';
//     } else {
//         video.pause();
//         playPauseBtn.textContent = 'Play';
//     }
// });


document.addEventListener('DOMContentLoaded', () => {
  const burgerBtn = document.querySelector('.burger-menu');
  const panel = document.querySelector('.burger-nav');
  const backdrop = document.querySelector('.backdrop');
  const focusable = () => panel.querySelectorAll('a,button,[tabindex]:not([tabindex="-1"])');

  const openMenu = () => {
    panel.hidden = false;
    backdrop.hidden = false;
    // allow transition
    requestAnimationFrame(() => panel.classList.add('open'));
    burgerBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    // focus first link
    const first = focusable()[0]; first && first.focus();
  };

  const closeMenu = () => {
    panel.classList.remove('open');
    burgerBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    backdrop.hidden = true;
    // wait for slide up then hide
    panel.addEventListener('transitionend', () => { panel.hidden = true; }, { once:true });
    burgerBtn.focus();
  };

  burgerBtn.addEventListener('click', () => {
    const isOpen = panel.classList.contains('open');
    isOpen ? closeMenu() : openMenu();
  });

  backdrop.addEventListener('click', closeMenu);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('open')) closeMenu();
  });
});
