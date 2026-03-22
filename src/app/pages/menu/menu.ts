import { Component, OnInit, OnDestroy, CUSTOM_ELEMENTS_SCHEMA, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-menu',
  imports: [RouterLink],
  templateUrl: './menu.html',
  styleUrl: './menu.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  encapsulation: ViewEncapsulation.None
})
export class Menu implements OnInit, OnDestroy {

  private backTopBtn: HTMLElement | null = null;
  private resenasCache: any[] = [];
  private filtroActual = 'all';

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    window.scrollTo(0, 0);
    document.body.classList.add('loaded');
    document.body.classList.remove('modal-open', 'nav-active', 'maps-open');
    document.body.style.height = 'auto';
    this.backTopBtn = document.querySelector('[data-back-top-btn]');
    window.addEventListener('scroll', this.onScroll.bind(this));
    setTimeout(() => {
      this.iniciarTabs();
      this.iniciarCards();
      this.aplicarSesionMenu();
      this.cargarResenas();
      this.ajustarNavTop();
      this.iniciarStarPicker();
      this.iniciarFiltros();
    }, 300);
  }

  ngOnDestroy() {
    window.removeEventListener('scroll', this.onScroll.bind(this));
    document.body.style.height = '';
    document.body.classList.remove('modal-open', 'nav-active', 'maps-open');
  }

  onScroll() {
    if (!this.backTopBtn) return;
    this.backTopBtn.classList.toggle('active', window.scrollY >= 200);
  }

  /* ── Tabs ── */
  iniciarTabs() {
    const tabs = document.querySelectorAll('.cat-tab');
    const sections = document.querySelectorAll('.menu-section');

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const target = document.getElementById((tab as HTMLElement).dataset['target'] || '');
        if (target) {
          const sessionBar  = document.querySelector('.menu-session-bar') as HTMLElement;
          const categoryNav = document.querySelector('.category-nav') as HTMLElement;
          const offset = (sessionBar  ? sessionBar.offsetHeight  : 0)
                       + (categoryNav ? categoryNav.offsetHeight : 0)
                       + 20;
          const top = target.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      });
    });

    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = (entry.target as HTMLElement).id;
          tabs.forEach(t => t.classList.toggle('active', (t as HTMLElement).dataset['target'] === id));
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });

    sections.forEach(s => sectionObserver.observe(s));
  }

  /* ── Cards reveal ── */
  iniciarCards() {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('revealed');
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.dish-card, .drink-card, .dessert-card, .menu-section-header')
      .forEach(el => observer.observe(el));
  }

  /* ── Ajustar nav top ── */
  ajustarNavTop() {
    const sessionBar  = document.getElementById('menuSessionBar');
    const categoryNav = document.querySelector('.category-nav') as HTMLElement;
    if (!sessionBar || !categoryNav) return;
    categoryNav.style.top = sessionBar.offsetHeight + 'px';
  }

  /* ── Sesión ── */
  aplicarSesionMenu() {
    const sesion = this.getSesion();
    const bloqueados = this.getBloqueados();

    const elGuest  = document.getElementById('msbGuest');
    const elUser   = document.getElementById('msbUser');
    const elNombre = document.getElementById('msbNombre');
    const elBadge  = document.getElementById('msbBadge');
    const elAdmin  = document.getElementById('msbBtnAdmin');

    if (sesion) {
      const bloqueado = bloqueados.includes(sesion.email) && sesion.rol !== 'admin';
      if (bloqueado) { localStorage.removeItem('da_sesion'); window.location.reload(); return; }

      if (elGuest)  elGuest.style.display  = 'none';
      if (elUser)   elUser.style.display   = 'flex';
      if (elNombre) elNombre.textContent   = sesion.nombre;
      if (elBadge) {
        elBadge.textContent = sesion.rol === 'admin' ? 'Administrador' : 'Cliente';
        elBadge.className   = `msb-badge ${sesion.rol === 'admin' ? 'msb-badge--admin' : 'msb-badge--cliente'}`;
      }
      if (elAdmin) elAdmin.style.display = sesion.rol === 'admin' ? 'flex' : 'none';
    } else {
      if (elGuest) elGuest.style.display = 'flex';
      if (elUser)  elUser.style.display  = 'none';
    }

    const btnLogout = document.getElementById('msbBtnLogout');
    if (btnLogout) {
      btnLogout.addEventListener('click', () => {
        if (confirm('¿Deseas cerrar sesión?')) {
          localStorage.removeItem('da_sesion');
          window.location.reload();
        }
      });
    }
  }

  /* ── Helpers localStorage ── */
  getSesion() {
    try { return JSON.parse(localStorage.getItem('da_sesion') || 'null'); } catch { return null; }
  }
  getBloqueados(): string[] {
    try { return JSON.parse(localStorage.getItem('da_bloqueados') || '[]'); } catch { return []; }
  }

  /* ── Utilidades ── */
  escapeHtml(str: string) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  formatFecha(iso: string) {
    try {
      return new Date(iso).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return ''; }
  }

  renderStars(n: number, size = 'md') {
    let html = `<span class="stars stars--${size}">`;
    for (let i = 1; i <= 5; i++) {
      html += `<span class="star ${i <= n ? 'star--on' : 'star--off'}">★</span>`;
    }
    html += '</span>';
    return html;
  }

  /* ── Resumen de calificaciones ── */
  renderSummary(resenas: any[]) {
    const summaryEl = document.getElementById('reviewsSummary');
    if (!summaryEl) return;

    if (!resenas.length) { summaryEl.style.display = 'none'; return; }

    summaryEl.style.display = 'flex';
    const total = resenas.length;
    const sum   = resenas.reduce((acc: number, r: any) => acc + r.estrellas, 0);
    const avg   = (sum / total).toFixed(1);

    const avgEl   = document.getElementById('reviewsAvgNum');
    const starsEl = document.getElementById('reviewsAvgStars');
    const labelEl = document.getElementById('reviewsAvgLabel');
    const barsEl  = document.getElementById('reviewsBars');

    if (avgEl)   avgEl.textContent   = avg;
    if (starsEl) starsEl.innerHTML   = this.renderStars(Math.round(Number(avg)), 'lg');
    if (labelEl) labelEl.textContent = total + (total === 1 ? ' reseña' : ' reseñas');

    if (barsEl) {
      let barsHTML = '';
      for (let s = 5; s >= 1; s--) {
        const count = resenas.filter((r: any) => r.estrellas === s).length;
        const pct   = total ? Math.round((count / total) * 100) : 0;
        barsHTML += `
          <div class="reviews-bar-row">
            <span class="reviews-bar-label">${s}★</span>
            <div class="reviews-bar-track"><div class="reviews-bar-fill" style="width:${pct}%"></div></div>
            <span class="reviews-bar-count">${count}</span>
          </div>`;
      }
      barsEl.innerHTML = barsHTML;
    }
  }

  /* ── Render lista de reseñas ── */
  renderLista(resenas: any[], sesion: any) {
    const listEl    = document.getElementById('reviewsList');
    const emptyEl   = document.getElementById('reviewsEmpty');
    const loadEl    = document.getElementById('reviewsLoading');
    const veilEl    = document.getElementById('reviewsVeil');
    const formWrap  = document.getElementById('reviewsFormWrap');
    const listHeader = document.getElementById('reviewsListHeader');

    if (loadEl) loadEl.style.display = 'none';

    if (!sesion) {
      if (formWrap)   formWrap.style.display   = 'none';
      if (listHeader) listHeader.style.display = 'none';
      if (veilEl)     veilEl.style.display     = 'flex';
      if (listEl && resenas.length) {
        listEl.innerHTML = resenas.slice(0, 3).map(() => `
          <div class="review-card review-card--ghost">
            <div class="review-header">
              <div class="review-user">
                <div class="review-avatar review-avatar--ghost"></div>
                <div>
                  <span class="review-ghost-bar" style="width:90px"></span>
                  <span class="review-ghost-bar" style="width:120px;margin-top:4px"></span>
                </div>
              </div>
            </div>
            <div class="review-ghost-bar" style="width:90%;height:12px;margin-top:12px"></div>
            <div class="review-ghost-bar" style="width:65%;height:12px;margin-top:8px"></div>
          </div>`).join('');
      }
      return;
    }

    if (veilEl)     veilEl.style.display     = 'none';
    if (formWrap)   formWrap.style.display   = 'block';
    if (listHeader) listHeader.style.display = 'flex';

    let filtradas = resenas;
    if (this.filtroActual !== 'all') {
      if (this.filtroActual === '1-2') {
        filtradas = resenas.filter((r: any) => r.estrellas <= 2);
      } else {
        filtradas = resenas.filter((r: any) => r.estrellas === parseInt(this.filtroActual));
      }
    }

    if (!filtradas.length) {
      if (listEl)  listEl.innerHTML       = '';
      if (emptyEl) emptyEl.style.display  = 'flex';
      return;
    }

    if (emptyEl) emptyEl.style.display = 'none';
    const esAdmin = sesion.rol === 'admin';

    if (listEl) {
      listEl.innerHTML = filtradas.map((r: any) => `
        <div class="review-card" data-id="${r.id}">
          <div class="review-header">
            <div class="review-user">
              <div class="review-avatar">${this.escapeHtml(r.autor.charAt(0).toUpperCase())}</div>
              <div>
                <span class="review-name">${this.escapeHtml(r.autor)}</span>
                <span class="review-plato">${this.escapeHtml(r.plato)}</span>
              </div>
            </div>
            <div class="review-meta">
              ${this.renderStars(r.estrellas, 'sm')}
              <span class="review-date">${this.formatFecha(r.fecha)}</span>
            </div>
          </div>
          ${r.comentario ? `<p class="review-comment">"${this.escapeHtml(r.comentario)}"</p>` : ''}
          ${esAdmin ? `<button class="review-delete-btn" data-id="${r.id}">
            <ion-icon name="trash-outline"></ion-icon> Eliminar
          </button>` : ''}
        </div>`).join('');

      if (esAdmin) {
        listEl.querySelectorAll('.review-delete-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (!confirm('¿Eliminar esta reseña?')) return;
            const resenas = JSON.parse(localStorage.getItem('da_resenas') || '[]')
              .filter((r: any) => r.id !== (btn as HTMLElement).dataset['id']);
            localStorage.setItem('da_resenas', JSON.stringify(resenas));
            this.cargarResenas();
          });
        });
      }
    }
  }

  /* ── Cargar reseñas ── */
  cargarResenas() {
    const loadEl = document.getElementById('reviewsLoading');
    const listEl = document.getElementById('reviewsList');
    if (loadEl) loadEl.style.display = 'flex';
    if (listEl) listEl.innerHTML = '';

    try {
      this.resenasCache = JSON.parse(localStorage.getItem('da_resenas') || '[]');
    } catch { this.resenasCache = []; }

    const sesion = this.getSesion();
    this.renderSummary(this.resenasCache);
    this.renderLista(this.resenasCache, sesion);
  }

  /* ── Filtros de reseñas ── */
  iniciarFiltros() {
    document.querySelectorAll('.reviews-filter').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.reviews-filter').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.filtroActual = (btn as HTMLElement).dataset['filter'] || 'all';
        this.renderLista(this.resenasCache, this.getSesion());
      });
    });
  }

  /* ── Star picker ── */
  iniciarStarPicker() {
    const starBtns  = document.querySelectorAll('.star-btn');
    const starInput = document.getElementById('reviewStars') as HTMLInputElement;
    const starLabel = document.getElementById('starLabel');
    const LABELS    = ['', 'Muy malo', 'Malo', 'Regular', 'Bueno', 'Excelente'];
    let seleccionadas = 0;

    const pintar = (n: number, hover: boolean) => {
      starBtns.forEach(btn => {
        const v = parseInt((btn as HTMLElement).dataset['value'] || '0');
        btn.classList.toggle('active', v <= n);
        btn.classList.toggle('hover', v <= n && hover);
      });
    };

    starBtns.forEach(btn => {
      const val = parseInt((btn as HTMLElement).dataset['value'] || '0');
      btn.addEventListener('mouseenter', () => pintar(val, true));
      btn.addEventListener('mouseleave', () => pintar(seleccionadas, false));
      btn.addEventListener('click', () => {
        seleccionadas = val;
        if (starInput) starInput.value = String(val);
        if (starLabel) starLabel.textContent = LABELS[val];
        pintar(val, false);
      });
    });

    // Contador de caracteres
    const textarea  = document.getElementById('reviewComentario') as HTMLTextAreaElement;
    const charCount = document.getElementById('charCount');
    if (textarea && charCount) {
      textarea.addEventListener('input', () => {
        charCount.textContent = textarea.value.length + ' / 300';
      });
    }

    // Submit
    document.getElementById('reviewsForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const sesion  = this.getSesion();
      if (!sesion) return;

      const plato      = (document.getElementById('reviewPlato') as HTMLSelectElement).value;
      const estrellas  = parseInt(starInput?.value || '0');
      const comentario = (document.getElementById('reviewComentario') as HTMLTextAreaElement).value.trim();
      const errEl      = document.getElementById('reviewsFormError');

      if (!plato)      { if (errEl) errEl.textContent = 'Selecciona un platillo.'; return; }
      if (!estrellas)  { if (errEl) errEl.textContent = 'Selecciona una calificación.'; return; }

      const yaReseno = this.resenasCache.find((r: any) => r.email === sesion.email && r.plato === plato);
      if (yaReseno) { if (errEl) errEl.textContent = 'Ya dejaste una reseña para este platillo.'; return; }

      const submitBtn = document.getElementById('reviewsSubmitBtn') as HTMLButtonElement;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.innerHTML = '<span>Publicando…</span>'; }

      const resenas = [...this.resenasCache];
      resenas.unshift({
        id: Date.now().toString(),
        autor: sesion.nombre,
        email: sesion.email,
        plato, estrellas, comentario,
        fecha: new Date().toISOString()
      });
      localStorage.setItem('da_resenas', JSON.stringify(resenas));

      (document.getElementById('reviewsForm') as HTMLFormElement).reset();
      seleccionadas = 0;
      if (starInput) starInput.value = '0';
      if (starLabel) starLabel.textContent = 'Selecciona una calificación';
      if (charCount) charCount.textContent = '0 / 300';
      pintar(0, false);
      if (errEl) errEl.textContent = '';

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>Publicar reseña</span><ion-icon name="send-outline"></ion-icon>';
      }

      this.cargarResenas();
      document.getElementById('reviewsList')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}