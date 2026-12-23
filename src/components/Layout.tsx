import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { AppRoute } from '../types/slang';
import { useI18n } from '../i18n/i18nContext';
import { LanguageSelect } from './LanguageSelect';

interface LayoutProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  totalEntries: number;
  favoritesCount: number;
  pendingCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ labelKey: 'discover' | 'categories' | 'tools' | 'saved' | 'community'; route: AppRoute; key: string }> = [
  { labelKey: 'discover', route: { view: 'home' }, key: 'home' },
  { labelKey: 'categories', route: { view: 'categories' }, key: 'categories' },
  { labelKey: 'tools', route: { view: 'tools', tab: 'translator' }, key: 'tools' },
  { labelKey: 'saved', route: { view: 'saved' }, key: 'saved' },
  { labelKey: 'community', route: { view: 'community', tab: 'submit' }, key: 'community' },
];

export function Layout({
  route,
  onNavigate,
  theme,
  onToggleTheme,
  totalEntries,
  favoritesCount,
  pendingCount,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useI18n();

  const activeKey =
    route.view === 'category'
      ? 'categories'
      : route.view === 'browse' || route.view === 'word'
      ? 'home'
      : route.view;

  const handleNav = (next: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(next);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC] dark:bg-[#0B0B10] text-[#111118] dark:text-[#F3F4F6] transition-colors duration-200">
      {/* Strict 3-zone top bar contract */}
      <header className="sticky top-0 z-40 bg-[#FAFAFC]/95 dark:bg-[#0B0B10]/95 backdrop-blur-sm border-b border-[#E5E7EB] dark:border-[#222230]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNav({ view: 'home' })}
            className="text-lg font-bold tracking-tight text-[#111118] dark:text-[#F3F4F6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            SLANGIFY
          </button>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#111118] dark:text-[#F3F4F6] border-indigo-700 dark:border-indigo-400'
                      : 'text-[#5B616E] dark:text-[#A0A6B4] border-transparent hover:text-[#111118] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {t.nav[item.labelKey]}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNav({ view: 'community', tab: 'submit' })}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.submitWord}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg text-[#111118] dark:text-[#F3F4F6] hover:bg-[#ECEEF2] dark:hover:bg-[#1B1B26] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#E5E7EB] dark:border-[#222230] bg-white dark:bg-[#13131B] px-4 py-3 space-y-1"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  activeKey === item.key
                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-200'
                    : 'text-[#2D313A] dark:text-[#D1D5DB] hover:bg-[#F3F4F6] dark:hover:bg-[#1D1D29]'
                }`}
              >
                {t.nav[item.labelKey]}
              </button>
            ))}
            <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#222230] flex items-center justify-between px-3 py-2">
              <span className="text-xs text-[#5B616E] dark:text-[#A0A6B4]">{t.utility.language}</span>
              <LanguageSelect />
            </div>
            <div className="border-t border-[#E5E7EB] dark:border-[#222230] flex items-center justify-between px-3 py-2">
              <span className="text-xs text-[#5B616E] dark:text-[#A0A6B4]">
                {theme === 'light' ? t.utility.light : t.utility.dark}
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D4D7DF] dark:border-[#2A2A3B] text-[#111118] dark:text-[#F3F4F6] cursor-pointer"
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                <span>{theme === 'light' ? t.utility.dark : t.utility.light}</span>
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Editorial utility ribbon (non-sticky so mobile sticky cap stays tiny) */}
      <div className="border-b border-[#ECEDF1] dark:border-[#1B1B26] bg-[#F4F5F8] dark:bg-[#0F0F16]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-[#5B616E] dark:text-[#A0A6B4]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="tabular-nums font-medium text-[#2D313A] dark:text-[#D1D5DB]">
              {totalEntries} {t.utility.entries}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t.utility.culturalCategories}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'browse' })}
              className="hidden sm:inline hover:text-indigo-700 dark:hover:text-indigo-300 underline-offset-2 hover:underline cursor-pointer"
            >
              {t.utility.browseFullLexicon}
            </button>
            {favoritesCount > 0 && (
              <>
                <span aria-hidden="true" className="hidden md:inline">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'saved' })}
                  className="hidden md:inline tabular-nums hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                >
                  {favoritesCount} {t.utility.savedCount}
                </button>
              </>
            )}
            {pendingCount > 0 && (
              <>
                <span aria-hidden="true" className="hidden md:inline">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'community', tab: 'moderation' })}
                  className="hidden md:inline tabular-nums hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                >
                  {pendingCount} {t.utility.pendingReview}
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <span className="hidden lg:inline text-[#6B7280] dark:text-[#8E95A5]">
              {t.utility.pressToSearch} <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white dark:bg-[#191924] border border-[#DCDEE5] dark:border-[#2A2A3B]">/</kbd> {t.utility.toSearch}
            </span>
            <LanguageSelect compact />
            <span aria-hidden="true" className="text-[#D4D7DF] dark:text-[#2A2A3B]">·</span>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2D313A] dark:text-[#D1D5DB] hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.utility.dark}</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.utility.light}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-[#E5E7EB] dark:border-[#222230] bg-white dark:bg-[#0F0F16] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <p className="text-base font-bold tracking-tight text-[#111118] dark:text-[#F3F4F6]">
                SLANGIFY
              </p>
              <p className="text-sm text-[#5B616E] dark:text-[#A0A6B4] mt-2 max-w-xs leading-relaxed">
                {t.footer.tagline}
              </p>
              <div className="mt-4">
                <LanguageSelect />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <p className="font-semibold text-[#111118] dark:text-[#F3F4F6]">{t.footer.explore}</p>
                <button type="button" onClick={() => onNavigate({ view: 'browse' })} className="block text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer">
                  {t.utility.browseFullLexicon}
                </button>
                <button type="button" onClick={() => onNavigate({ view: 'categories' })} className="block text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer">
                  {t.categories.allCategories}
                </button>
                <button type="button" onClick={() => onNavigate({ view: 'saved' })} className="block text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer">
                  {t.saved.bookmarkedWords}
                </button>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-[#111118] dark:text-[#F3F4F6]">{t.footer.toolsMore}</p>
                <button type="button" onClick={() => onNavigate({ view: 'tools', tab: 'translator' })} className="block text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer">
                  {t.tools.translator}
                </button>
                <button type="button" onClick={() => onNavigate({ view: 'tools', tab: 'quiz' })} className="block text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer">
                  {t.tools.quiz}
                </button>
                <button type="button" onClick={() => onNavigate({ view: 'tools', tab: 'compare' })} className="block text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer">
                  {t.tools.compare}
                </button>
                <a href="/admin.html" className="block text-[#5B616E] dark:text-[#A0A6B4] hover:text-indigo-700 dark:hover:text-indigo-300">
                  Admin Site
                </a>
              </div>
            </div>
            <div className="text-sm text-[#5B616E] dark:text-[#A0A6B4] space-y-2">
              <p className="font-semibold text-[#111118] dark:text-[#F3F4F6]">{t.footer.storageNotice}</p>
              <p className="leading-relaxed">
                Favorites, search history, theme, and language stay local in your browser. Community submissions, reports, and approved words sync via Cloud Firestore.
              </p>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed pt-1">
                {t.footer.languageNote}
              </p>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-[#ECEDF1] dark:border-[#1E1E2A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span>© {new Date().getFullYear()} SLANGIFY</span>
            <span>{t.footer.attributionFooter}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
