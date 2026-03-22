import { Component, OnInit, OnDestroy, HostListener, CUSTOM_ELEMENTS_SCHEMA, ChangeDetectorRef, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
    encapsulation: ViewEncapsulation.None,
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class Inicio implements OnInit, OnDestroy {

  loaded = false;
  navbarActive = false;
  headerActive = false;
  headerHide = false;
  backTopActive = false;
  currentSlide = 0;

  private lastScrollPos = 0;
  private autoSlideInterval: any;

  constructor(private cdr: ChangeDetectorRef) {}

ngOnInit() {
  setTimeout(() => {
    this.loaded = true;
    document.body.classList.add('loaded');
    this.cdr.detectChanges();
  }, 800);
  this.iniciarAutoSlide();
  this.iniciarMapa();
  this.iniciarParallax(); // ← agrega esto
}

iniciarParallax() {
  window.addEventListener('mousemove', (event: MouseEvent) => {
    const items = document.querySelectorAll('[data-parallax-item]');
    if (!items.length) return;
    let x = (event.clientX / window.innerWidth)  * 10 - 5;
    let y = (event.clientY / window.innerHeight) * 10 - 5;
    x = -x; y = -y;
    items.forEach(item => {
      const speed = Number((item as HTMLElement).dataset['parallaxSpeed']) || 1;
      (item as HTMLElement).style.transform = `translate3d(${x * speed}px, ${y * speed}px, 0px)`;
    });
  });
}

  ngOnDestroy() {
    clearInterval(this.autoSlideInterval);
  }

  @HostListener('window:scroll')
  onScroll() {
    const scrollY = window.scrollY;
    if (scrollY >= 50) {
      this.headerActive = true;
      this.backTopActive = true;
      this.headerHide = scrollY > this.lastScrollPos;
    } else {
      this.headerActive = false;
      this.backTopActive = false;
    }
    this.lastScrollPos = scrollY;
  }

toggleNavbar() {
  this.navbarActive = !this.navbarActive;
  document.body.classList.toggle('nav-active', this.navbarActive);
}

  slideSiguiente() {
    this.currentSlide = this.currentSlide >= 2 ? 0 : this.currentSlide + 1;
  }

  slideAnterior() {
    this.currentSlide = this.currentSlide <= 0 ? 2 : this.currentSlide - 1;
  }

  iniciarAutoSlide() {
    this.autoSlideInterval = setInterval(() => this.slideSiguiente(), 7000);
  }

  iniciarMapa() {
    setTimeout(() => {
      const wrap = document.getElementById('locationMap');
      if (!wrap) return;
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d240!2d-96.9465183!3d18.8986703!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85c4e5727101eb83%3A0xa71058ac2887a2e!2sDon%20Appetite!5e0!3m2!1ses!2smx!4v1700000000000!5m2!1ses!2smx';
      iframe.width = '100%';
      iframe.height = '100%';
      iframe.style.border = '0';
      iframe.loading = 'lazy';
      iframe.title = 'Ubicación Don Appetite en Google Maps';
      wrap.appendChild(iframe);
    }, 1000);
  }
}