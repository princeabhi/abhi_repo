import { render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { Amount } from '@/design/components/Amount';
import { ThemeProvider } from '@/design/theme';
import { initI18n } from '@/i18n';

jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'en', regionCode: 'SA', currencyCode: 'SAR', textDirection: 'ltr' }],
}));

async function renderWithProviders(ui: React.ReactElement, lang: 'en' | 'ar' = 'en') {
  const i18n = initI18n(lang);
  return await render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider pref="dark" language={lang} isRTL={lang === 'ar'}>
        {ui}
      </ThemeProvider>
    </I18nextProvider>,
  );
}

describe('<Amount />', () => {
  it('renders INR with lakh grouping and a spoken label', async () => {
    await renderWithProviders(<Amount value={{ amountMinor: 10_000_000, currency: 'INR' }} />);
    expect(await screen.findByText('₹1,00,000.00')).toBeTruthy();
    expect(screen.getByLabelText('100000.00 Indian Rupee')).toBeTruthy();
  });

  it('renders KWD with 3 decimals', async () => {
    await renderWithProviders(<Amount value={{ amountMinor: 1250, currency: 'KWD' }} />);
    expect(await screen.findByText('KWD 1.250')).toBeTruthy();
  });

  it('uses Arabic symbol in Arabic', async () => {
    await renderWithProviders(<Amount value={{ amountMinor: 4999, currency: 'SAR' }} />, 'ar');
    expect(await screen.findByText('49.99 ر.س')).toBeTruthy();
  });
});
