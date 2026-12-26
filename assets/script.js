document.addEventListener('DOMContentLoaded', () => {
  const pages = {
    home: document.getElementById('page-home'),
    about: document.getElementById('page-about'),
    mentorship: document.getElementById('page-mentorship'),
    involved: document.getElementById('page-involved'),
    contact: document.getElementById('page-contact')
  };
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');

  function isAuthHash(name){
    return !name || name.includes('access_token') || name.includes('confirmation_token') || name.includes('recovery_token') || name.includes('invite_token') || name.includes('type=');
  }

  function showPage(name){
    if(isAuthHash(name)) return;
    name = name.split('?')[0].split('&')[0];
    if(!pages[name]) return;
    Object.values(pages).forEach(p => { if(p) p.classList.remove('active'); });
    pages[name].classList.add('active');
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.classList.toggle('active', el.getAttribute('data-nav') === name);
    });
    if(mobileMenu) mobileMenu.style.display = 'none';
    if(hamburger) hamburger.textContent = '☰';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try { history.replaceState(null, '', '#' + name); } catch(e){}
  }
  window.showPage = showPage;

  window.selectRole = function(role){
    const select = document.getElementById('inv-role');
    if(select) select.value = role;
    showPage('involved');
    setTimeout(() => {
      const form = document.getElementById('involveForm');
      const gate = document.getElementById('authGate');
      const target = (form && getComputedStyle(form).display !== 'none') ? form : gate;
      if(target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  document.body.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nav], [data-role]');
    if(!btn) return;
    e.preventDefault();
    const target = btn.getAttribute('data-nav');
    const role = btn.getAttribute('data-role');
    if(target) showPage(target);
    if(role){
      if(target !== 'involved') showPage('involved');
      window.selectRole(role);
    }
  });

  if(hamburger && mobileMenu){
    hamburger.addEventListener('click', () => {
      const isOpen = mobileMenu.style.display === 'block';
      mobileMenu.style.display = isOpen ? 'none' : 'block';
      hamburger.textContent = isOpen ? '☰' : '✕';
    });
  }

  const rawHash = location.hash.replace('#','');
  if(rawHash && !isAuthHash(rawHash) && pages[rawHash]) showPage(rawHash);

  // Netlify Identity
  const authGate = document.getElementById('authGate');
  const involveForm = document.getElementById('involveForm');
  const authLoggedIn = document.getElementById('authLoggedIn');
  const loggedInEmail = document.getElementById('loggedInEmail');
  let currentUser = null;

  function updateAuthUI(user){
    currentUser = user || null;
    if(!authGate || !involveForm) return;
    if(user){
      authGate.style.display = 'none';
      involveForm.style.display = 'block';
      if(authLoggedIn) authLoggedIn.style.display = 'flex';
      if(loggedInEmail) loggedInEmail.textContent = user.email;
      const emailField = document.getElementById('inv-email');
      if(emailField) emailField.value = user.email;
      const nameField = document.getElementById('inv-name');
      if(nameField && !nameField.value && user.user_metadata && user.user_metadata.full_name){
        nameField.value = user.user_metadata.full_name;
      }
    } else {
      authGate.style.display = 'block';
      involveForm.style.display = 'none';
      if(authLoggedIn) authLoggedIn.style.display = 'none';
    }
  }

  if(window.netlifyIdentity){
    window.netlifyIdentity.on('init', updateAuthUI);
    window.netlifyIdentity.on('login', (user) => {
      updateAuthUI(user);
      window.netlifyIdentity.close();
      showPage('involved');
    });
    window.netlifyIdentity.on('logout', () => updateAuthUI(null));
  }

  const loginBtn = document.getElementById('identityLoginBtn');
  const signupBtn = document.getElementById('identitySignupBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  if(loginBtn) loginBtn.addEventListener('click', () => window.netlifyIdentity.open('login'));
  if(signupBtn) signupBtn.addEventListener('click', () => window.netlifyIdentity.open('signup'));
  if(logoutBtn) logoutBtn.addEventListener('click', () => window.netlifyIdentity.logout());

  // Netlify Forms
  function submitNetlifyForm(form){
    return fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString()
    });
  }

  if(involveForm){
    involveForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if(!currentUser){
        alert('Please sign in first.');
        window.netlifyIdentity.open('login');
        return;
      }
      const btn = involveForm.querySelector('button[type="submit"]');
      const orig = btn.textContent;
      btn.textContent = 'Submitting...';
      btn.disabled = true;
      try{
        await submitNetlifyForm(involveForm);
        document.getElementById('involveSuccess').style.display = 'block';
        involveForm.reset();
        document.getElementById('inv-email').value = currentUser.email;
      }catch(err){
        alert('Could not submit. Please try again.');
      }
      btn.textContent = orig;
      btn.disabled = false;
    });
  }

  const contactForm = document.getElementById('contactForm');
  if(contactForm){
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const honeypot = document.getElementById('contact-honeypot');
      if(honeypot && honeypot.value){
        document.getElementById('contactSuccess').style.display = 'block';
        return;
      }
      try{
        await submitNetlifyForm(contactForm);
        document.getElementById('contactSuccess').style.display = 'block';
        contactForm.reset();
      }catch(err){
        alert('Could not send. Please try again.');
      }
    });
  }

  // Accordion: one open per section
  document.querySelectorAll('.accordion').forEach(acc => {
    const items = acc.querySelectorAll('.accordion-item');
    items.forEach(item => {
      item.addEventListener('toggle', () => {
        if(item.open) items.forEach(other => { if(other !== item) other.open = false; });
      });
    });
  });
});