import {
  Component,
  OnInit,
  AfterViewInit,
  ViewChildren,
  QueryList,
  ElementRef,
  HostListener,
  ViewChild
} from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';

interface LoginRequest {
  email: string;
  password: string;
}

@Component({
  selector: 'app-login',
  standalone:false,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit, AfterViewInit {
  loginData: LoginRequest = { email: '', password: '' };

  // coding + mathematical symbols (no alphabets)
  symbols: string[] = [
    '[', ']', '{', '}', '(', ')', '<', '>', ';', ':', '=', '+', '-', '*', '/', '&',
    '|', '^', '~', '#', '$', '%', '!', '?', '@', '\\', '"', '\'', '`',
    'λ', '∞', '∑', '∫', 'π', 'Ω', '√', '≈', '≠', '±', '÷', '×',
    '∆', '∇', '∝', '∂', '∴', '∵', '∧', '∨', '¬', '∩', '∪', '∈', '∉', '∅', '∀', '∃'
  ];

  @ViewChild('symbolContainer', { static: true }) symbolContainer!: ElementRef<HTMLDivElement>;
  @ViewChildren('symbolSpan', { read: ElementRef }) symbolSpanList!: QueryList<ElementRef<HTMLSpanElement>>;

  // store original positions so we can return to them
  private originalPositions: { left: number; top: number }[] = [];

  // interaction
  private dragging = false;
  private pointerX = 0;
  private pointerY = 0;

  // effect configuration
  private readonly maxDistance = 160; // px radius of effect
  private readonly maxOffset = 100; // px maximum displacement

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    // Place symbols randomly once spans are rendered
    setTimeout(() => { // wait a tick so spans exist
      this.placeSymbolsRandomly();
    }, 0);
  }

  // Random, non-symmetric placement with light collision avoidance
  private placeSymbolsRandomly(): void {
    const container = this.symbolContainer.nativeElement;
    const containerRect = container.getBoundingClientRect();

    // ensure container is positioned for absolutely-positioned children
    container.style.position = container.style.position || 'absolute';

    const spans = this.symbolSpanList.toArray();
    this.originalPositions = [];

    // Try placing each symbol with a few retries to reduce overlap
    const placedRects: DOMRect[] = [];

    for (let i = 0; i < spans.length; i++) {
      const spanEl = spans[i].nativeElement;

      spanEl.style.position = 'absolute';
      spanEl.style.transition = 'transform 0.32s cubic-bezier(.2,.9,.2,1), opacity 0.32s ease';
      spanEl.style.opacity = '0.08';

      // measure span size (temporarily place offscreen to measure)
      spanEl.style.left = '-9999px';
      spanEl.style.top = '-9999px';

      // give browser a small opportunity to compute size
      const w = Math.max(12, spanEl.offsetWidth || 18);
      const h = Math.max(12, spanEl.offsetHeight || 18);

      // attempt positions with slight biased distribution (skewed random)
      let attempts = 0;
      let chosen: { left: number; top: number } | null = null;
      while (attempts < 60 && !chosen) {
        attempts++;
        // skewed random: combine uniform and gaussian-ish to avoid strict symmetry
        const rx = (Math.random() ** 1.6); // bias small -> edges more/less depending exponent
        const ry = (Math.random() ** 1.2);
        const left = 2 + rx * (containerRect.width - w - 4);
        const top = 2 + ry * (containerRect.height - h - 4);

        const rectCandidate = new DOMRect(left, top, w + 6, h + 6);
        // check overlap with previously placed rects
        const overlap = placedRects.some(r => this.rectsOverlap(r, rectCandidate));
        if (!overlap) {
          chosen = { left, top };
          placedRects.push(rectCandidate);
          break;
        }
      }

      // fallback: place anywhere if couldn't find non-overlapping spot
      if (!chosen) {
        const left = 2 + Math.random() * (containerRect.width - w - 4);
        const top = 2 + Math.random() * (containerRect.height - h - 4);
        chosen = { left, top };
      }

      // set styles and store original position
      spanEl.style.left = `${chosen.left}px`;
      spanEl.style.top = `${chosen.top}px`;
      this.originalPositions[i] = { left: chosen.left, top: chosen.top };

      // small per-span randomness CSS var for aesthetic rotation/scale
      spanEl.style.setProperty('--rand', (0.15 + Math.random() * 0.85).toFixed(2));
    }
  }

  private rectsOverlap(a: DOMRect, b: DOMRect): boolean {
    return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
  }

  // Pointer events on the container: we only react while dragging
  onPointerDown(ev: PointerEvent) {
    // capture pointer so we keep receiving moves
    (ev.target as Element).setPointerCapture?.(ev.pointerId);
    this.dragging = true;
    this.pointerX = ev.clientX;
    this.pointerY = ev.clientY;
    this.applyDisperseToSymbols();
  }

  onPointerUp(ev: PointerEvent) {
    try { (ev.target as Element).releasePointerCapture?.(ev.pointerId); } catch {}
    this.dragging = false;
    // smoothly reset to original positions
    this.resetSymbolsToOriginal();
  }

  @HostListener('document:pointermove', ['$event'])
  onPointerMove(ev: PointerEvent) {
    if (!this.dragging) return;
    this.pointerX = ev.clientX;
    this.pointerY = ev.clientY;
    this.applyDisperseToSymbols();
  }

  // disperse symbols away from current pointer location
  private applyDisperseToSymbols(): void {
    const spans = this.symbolSpanList.toArray();
    for (let i = 0; i < spans.length; i++) {
      const el = spans[i].nativeElement;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      const dx = cx - this.pointerX;
      const dy = cy - this.pointerY;
      const dist = Math.hypot(dx, dy);
      if (dist < this.maxDistance) {
        const strength = (this.maxDistance - dist) / this.maxDistance;
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);

        const moveX = nx * strength * this.maxOffset * (0.7 + Math.random() * 0.6);
        const moveY = ny * strength * this.maxOffset * (0.7 + Math.random() * 0.6);
        const rot = (strength * 360 * (0.6 + Math.random() * 0.8)).toFixed(1);
        const scale = 1 + 0.15 * strength;

        el.style.transform = `translate(${moveX}px, ${moveY}px) rotate(${rot}deg) scale(${scale})`;
        el.style.opacity = `${Math.min(1, 0.08 + strength * 0.75)}`;
        el.style.zIndex = `${Math.floor(1000 * strength) + 5}`;
      } else {
        // small subtle jitter if not affected (keeps non-symmetric feel)
        el.style.transform = `translate(0px, 0px) rotate(calc(-10deg + 20deg * var(--rand))) scale(1)`;
        el.style.opacity = '0.08';
        el.style.zIndex = '1';
      }
    }
  }

  private resetSymbolsToOriginal(): void {
    const spans = this.symbolSpanList.toArray();
    for (let i = 0; i < spans.length; i++) {
      const el = spans[i].nativeElement;
      el.style.transform = '';
      el.style.opacity = '0.08';
      el.style.zIndex = '1';
      // maintain original left/top; they are already set
    }
  }

  // basic login call (keep your implementation)
  login(): void {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    this.http.post('http://localhost:8080/api/User/login', this.loginData, { headers })
      .subscribe({
        next: (resp: any) => this.router.navigate(['/home']),
        error: () => alert('Login failed')
      });
  }
}
