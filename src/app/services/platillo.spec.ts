import { TestBed } from '@angular/core/testing';

import { Platillo } from './platillo';

describe('Platillo', () => {
  let service: Platillo;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Platillo);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
