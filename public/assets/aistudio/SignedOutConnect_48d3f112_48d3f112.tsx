import { DEFAULT_SPREADSHEET_ID } from '../data/workbookSitemap';

interface SignedOutConnectProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function SignedOutConnect({
  onSignIn,
  isSigningIn,
  notice,
}: SignedOutConnectProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            ប្រព័ន្ធគ្រប់គ្រងសាលា
          </span>
          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="btn-press whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60"
          >
            {isSigningIn ? 'កំពុងភ្ជាប់...' : 'ភ្ជាប់ Google Sheets'}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-6 py-12">
        <div className="animate-panel-enter w-full rounded-2xl border border-slate-200/90 bg-white p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              ប្រព័ន្ធគ្រប់គ្រងសាលារៀនបឋមសិក្សា
            </h1>
            <div className="text-xs text-blue-700 font-mono-num">
              លេខសម្គាល់ Sheet: {DEFAULT_SPREADSHEET_ID}
            </div>
          </div>

          {notice && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {notice}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="card-interactive rounded-xl border border-blue-100 bg-blue-50/70 p-3.5">
              <div className="font-bold text-blue-950">បញ្ជីឈ្មោះសិស្ស</div>
              <div className="text-blue-700 font-mono-num mt-0.5">Infor.Students2</div>
            </div>
            <div className="card-interactive rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5">
              <div className="font-bold text-indigo-950">ស្រង់ពិន្ទុ</div>
              <div className="text-indigo-700 font-mono-num mt-0.5">Insert.Jan–Final</div>
            </div>
            <div className="card-interactive rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5">
              <div className="font-bold text-emerald-950">វត្តមាន និង BMI</div>
              <div className="text-emerald-700 font-mono-num mt-0.5">Contact · TABLE.BMI</div>
            </div>
            <div className="card-interactive rounded-xl border border-amber-100 bg-amber-50/70 p-3.5">
              <div className="font-bold text-amber-950">កូដគ្រប់គ្រង</div>
              <div className="text-amber-700 font-mono-num mt-0.5">Apps Script + HTML</div>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="gsi-material-button"
            >
              <div className="gsi-material-button-state" />
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isSigningIn ? 'កំពុងចូលគណនី...' : 'ចូលគណនី Google'}
                </span>
              </div>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
