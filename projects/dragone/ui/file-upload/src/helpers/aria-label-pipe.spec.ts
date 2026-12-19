import { TestBed } from '@angular/core/testing';

import { AriaLabelPipe } from './aria-label-pipe';

describe(AriaLabelPipe, () => {
  const createAriaLabelPipe = () => {
    TestBed.configureTestingModule({ providers: [AriaLabelPipe] });
    return TestBed.inject(AriaLabelPipe);
  };

  it('creates an instance', () => {
    expect(createAriaLabelPipe()).toBeTruthy();
  });

  it('returns a basic label when the file name is unique', () => {
    const pipe = createAriaLabelPipe();
    const file = { name: 'report.pdf' } as File;

    expect(pipe.transform(file, [file])).toBe('Remove file report.pdf');
  });

  it('includes the index and total when the file name has duplicates', () => {
    const pipe = createAriaLabelPipe();
    const firstDuplicate = { name: 'image.png' } as File;
    const secondDuplicate = { name: 'image.png' } as File;

    expect(pipe.transform(firstDuplicate, [firstDuplicate, secondDuplicate])).toBe(
      'Remove file image.png (1 of 2)'
    );
    expect(pipe.transform(secondDuplicate, [firstDuplicate, secondDuplicate])).toBe(
      'Remove file image.png (2 of 2)'
    );
  });

  it('calculates the index only among files with the same name', () => {
    const pipe = createAriaLabelPipe();
    const otherFile = { name: 'notes.txt' } as File;
    const firstDuplicate = { name: 'invoice.pdf' } as File;
    const secondDuplicate = { name: 'invoice.pdf' } as File;
    const thirdDuplicate = { name: 'invoice.pdf' } as File;

    const files = [otherFile, firstDuplicate, secondDuplicate, thirdDuplicate];

    expect(pipe.transform(secondDuplicate, files)).toBe('Remove file invoice.pdf (2 of 3)');
  });
});
