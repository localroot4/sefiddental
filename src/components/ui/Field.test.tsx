import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PHONE_ERRORS } from '@/lib/phone';

import { ChipGroup, TextAreaField, TextField } from './Field';

describe('form fields (DESIGN.md Input and Chips; conversion.md 5.2)', () => {
  it('UF1 the label names the control; help is described; no error means valid', () => {
    render(
      <TextField
        id="hero-phone"
        name="phone"
        kind="tel"
        label="شمارهٔ موبایل"
        help="مثلاً ۰۹۱۲ ۳۴۵ ۶۷۸۹"
      />,
    );
    const input = screen.getByLabelText('شمارهٔ موبایل');
    expect(input.getAttribute('aria-describedby')).toBe('hero-phone-help');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.hasAttribute('placeholder')).toBe(false);
  });

  it('UF2 an error is announced: aria-invalid and the error id after the help id', () => {
    render(
      <TextField
        id="block-phone"
        name="phone"
        kind="tel"
        label="شمارهٔ موبایل"
        help="مثلاً ۰۹۱۲ ۳۴۵ ۶۷۸۹"
        error={PHONE_ERRORS.invalid}
      />,
    );
    const input = screen.getByLabelText('شمارهٔ موبایل');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('block-phone-help block-phone-error');
    expect(document.getElementById('block-phone-error')?.textContent).toBe(PHONE_ERRORS.invalid);
  });

  it('UF2b an invalid control keeps a danger focus ring (the brand ring would hide the error)', () => {
    render(<TextField id="n" name="name" label="نام" error="نام بلند است." />);
    expect(screen.getByLabelText('نام').className.split(' ')).toContain(
      'aria-invalid:outline-danger',
    );
  });

  it('UF3 the phone field is an LTR island with a numeric keypad and tel autocomplete', () => {
    render(<TextField id="p" name="phone" kind="tel" label="شمارهٔ موبایل" />);
    const input = screen.getByLabelText('شمارهٔ موبایل');
    expect(input.getAttribute('type')).toBe('tel');
    expect(input.getAttribute('dir')).toBe('ltr');
    expect(input.getAttribute('inputmode')).toBe('numeric');
    expect(input.getAttribute('autocomplete')).toBe('tel');
  });

  it('UF4 inputs are 44 px everywhere, the hero card too (F18); disabled stays disabled', () => {
    render(<TextField id="a" name="a" label="الف" disabled />);
    const a = screen.getByLabelText('الف');
    expect(a.className.split(' ')).toContain('min-h-target');
    expect(a.className).not.toContain('min-h-target-lg');
    expect(a.hasAttribute('disabled')).toBe(true);
  });

  it('UF5 the textarea counter is an LTR island next to the help', () => {
    render(
      <TextAreaField id="note" name="note" label="توضیح (اختیاری)" help="کمک" counter="۰/۵۰۰" />,
    );
    const counter = document.getElementById('note-counter')!;
    expect(counter.getAttribute('dir')).toBe('ltr');
    expect(counter.textContent).toBe('۰/۵۰۰');
    expect(screen.getByLabelText('توضیح (اختیاری)').tagName).toBe('TEXTAREA');
  });

  it('UF5b the counter turns danger with the over-limit error, as in the form islands (screens 8)', () => {
    const { rerender } = render(<TextAreaField id="n" label="توضیح" counter="۵۰۰/۵۰۰" />);
    expect(document.getElementById('n-counter')!.className).toContain('text-ink-muted');
    rerender(<TextAreaField id="n" label="توضیح" counter="۵۰۴/۵۰۰" error="طولانی است" />);
    const over = document.getElementById('n-counter')!.className;
    expect(over).toContain('text-danger');
    expect(over).not.toContain('text-ink-muted');
  });

  it('UF6 chips: one radio group in a named fieldset, the default checked, disabled kept', () => {
    render(
      <ChipGroup
        legend="چه زمانی برای نوبت راحت‌ترید؟ (اختیاری)"
        name="time"
        defaultValue="morning"
        options={[
          { value: 'morning', label: 'صبح' },
          { value: 'evening', label: 'عصر' },
          { value: 'any', label: 'فرقی ندارد', disabled: true },
        ]}
      />,
    );
    expect(
      screen.getByRole('group', { name: 'چه زمانی برای نوبت راحت‌ترید؟ (اختیاری)' }),
    ).toBeTruthy();
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios.map((r) => r.name)).toEqual(['time', 'time', 'time']);
    expect(radios.map((r) => r.checked)).toEqual([true, false, false]);
    expect(radios[2]?.disabled).toBe(true);
    expect(screen.getByRole('radio', { name: 'عصر' })).toBe(radios[1]);
  });

  it('UF7 a chip is a pill span after its radio, so checked, hover and ring are peer and group styles (no :has())', () => {
    const { container } = render(
      <ChipGroup
        legend="l"
        name="time"
        options={[
          { value: 'morning', label: 'صبح' },
          { value: 'any', label: 'فرقی ندارد', disabled: true },
        ]}
      />,
    );
    const [enabled, disabled] = [...container.querySelectorAll('label')];
    expect([...enabled!.children].map((el) => el.tagName)).toEqual(['INPUT', 'SPAN']);
    const [input, pill] = [...enabled!.children].map((el) => el.className.split(' '));
    expect(input).toContain('peer');
    expect(pill).toEqual(
      expect.arrayContaining([
        'min-h-target',
        'rounded-control',
        'border-[1.5px]',
        'border-line-strong',
        'bg-surface-raised',
        'group-hover/chip:border-brand',
        'peer-checked:border-brand',
        'peer-checked:bg-brand-soft',
        'peer-checked:text-brand-strong',
        'outline-offset-2',
        'outline-focus',
        'peer-focus-visible:outline-2',
      ]),
    );
    expect(enabled!.children[1]!.textContent).toBe('صبح');
    expect(enabled!.className.split(' ')).toEqual(
      expect.arrayContaining(['relative', 'rounded-control', 'group/chip', 'cursor-pointer']),
    );
    // Disabled is known when it renders: the whole pill dims, no hover.
    expect(disabled!.className.split(' ')).toEqual(
      expect.arrayContaining(['cursor-not-allowed', 'opacity-50']),
    );
    expect(disabled!.className).not.toContain('group/chip');
    expect(container.innerHTML).not.toContain('has-');
    expect(screen.getByRole('radio', { name: 'فرقی ندارد' })).toBeTruthy();
  });
});
