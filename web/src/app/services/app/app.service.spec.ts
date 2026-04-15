// ...existing code...
import { TestBed } from '@angular/core/testing';

import { AppService } from './app.service';
// ...existing code...

describe('AppService', () => {
  let service: AppService;

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [AppService],
    });
    service = TestBed.inject(AppService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize theme to dark by default', (done) => {
    service.appTheme$.subscribe((theme) => {
      expect(theme).toBe('dark');
      done();
    });
  });

  it('should initialize theme to light if localStorage is set', (done) => {
    localStorage.setItem('theme', 'light');
    const newService = new AppService();
    newService.appTheme$.subscribe((theme) => {
      expect(theme).toBe('light');
      done();
    });
  });

  it('should update theme and localStorage', (done) => {
    service.updateTheme('light');
    service.appTheme$.subscribe((theme) => {
      expect(theme).toBe('light');
      expect(localStorage.getItem('theme')).toBe('light');
      done();
    });
  });
});
