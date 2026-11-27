import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-brand-card border-t border-brand-border mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-brand-green rounded-lg flex items-center justify-center">
                <span className="text-brand-dark font-black text-sm">FF</span>
              </div>
              <span className="text-xl font-black">Fit<span className="text-brand-green">Fuel</span></span>
            </div>
            <p className="text-brand-muted leading-relaxed max-w-sm">
              Eat Clean. Train Hard. Build Your Strength. Premium gym diet meals delivered to your door, crafted for peak performance.
            </p>
            <div className="flex gap-4 mt-6">
              {["instagram", "facebook", "twitter", "youtube"].map((s) => (
                <a key={s} href="#" className="w-9 h-9 bg-brand-border rounded-lg flex items-center justify-center text-brand-muted hover:bg-brand-green/20 hover:text-brand-green transition-colors capitalize text-xs font-bold">
                  {s[0].toUpperCase()}
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-bold text-white mb-4">Quick Links</h3>
            <ul className="space-y-3">
              {[["Menu", "/menu"], ["About Us", "#"], ["How It Works", "#"], ["Track Order", "/orders"]].map(([label, href]) => (
                <li key={label}>
                  <Link to={href} className="text-brand-muted hover:text-brand-green transition-colors text-sm">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold text-white mb-4">Contact</h3>
            <ul className="space-y-3 text-sm text-brand-muted">
              <li className="flex items-start gap-2">
                <svg className="w-4 h-4 text-brand-green mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                123 Fitness Street, Mumbai, MH 400001
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-4 h-4 text-brand-green shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                +91 99999 99999
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-4 h-4 text-brand-green shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                hello@fitfuel.com
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-4 h-4 text-brand-green shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                7:00 AM – 10:00 PM
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-brand-border mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-brand-muted">
          <p>© {new Date().getFullYear()} FitFuel. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-brand-green transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-brand-green transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-brand-green transition-colors">Refund Policy</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
