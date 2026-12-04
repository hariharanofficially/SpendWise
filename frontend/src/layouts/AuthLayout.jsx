import { ChartNoAxesCombined, ShieldCheck } from 'lucide-react';
import { Brand } from '../components/layout/Shell';
export function AuthLayout({ children }) {
  return (
    <main className="auth-layout">
      <section className="auth-art">
        <Brand />
        <div className="auth-art-content">
          <div className="auth-art-icon">
            <ChartNoAxesCombined size={24} />
          </div>
          <h1>
            Track.
            <br />
            Understand.
            <br />
            <span>Save.</span>
          </h1>
          <p>See where your money goes and plan what comes next.</p>
          <div className="art-chart" aria-hidden="true">
            <svg viewBox="0 0 420 104" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chart-fill" x2="0" y2="1">
                  <stop stopColor="#60a5fa" stopOpacity=".35" />
                  <stop offset="1" stopColor="#60a5fa" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0 85 C40 95 60 46 105 63 S160 78 203 48 S273 56 310 33 S365 40 420 4 V104 H0Z"
                fill="url(#chart-fill)"
              />
              <path
                d="M0 85 C40 95 60 46 105 63 S160 78 203 48 S273 56 310 33 S365 40 420 4"
                fill="none"
                stroke="#93c5fd"
                strokeWidth="3"
              />
            </svg>
          </div>
        </div>
        <div className="auth-footer">
          <ShieldCheck size={17} /> Your finances, in your own workspace
        </div>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form">
          <div className="compact-brand">
            <Brand />
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
