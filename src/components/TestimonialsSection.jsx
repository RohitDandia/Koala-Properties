import React from 'react';
import { Quote } from 'lucide-react';

export default function TestimonialsSection({ testimonials }) {
  return (
    <section id="testimonials" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="text-center max-w-2xl mx-auto">
        <div
          className="text-xs font-semibold uppercase tracking-[0.22em]"
          style={{ color: 'var(--brand-accent)' }}
        >
          CLIENT PERSPECTIVES
        </div>
        <h2
          className="mt-2 font-display text-3xl font-semibold sm:text-4xl lg:text-5xl"
          style={{ color: 'var(--text-main)' }}
        >
          Trusted by Discerning Homeowners
        </h2>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {testimonials.map((item, idx) => (
          <blockquote key={idx} className="card-surface flex flex-col justify-between p-7">
            <div>
              <Quote className="h-7 w-7 opacity-80" style={{ color: 'var(--brand-accent)' }} />
              <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: 'var(--text-main)' }}>
                “{item.quote}”
              </p>
            </div>
            <footer className="mt-6 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="font-display text-xl font-semibold" style={{ color: 'var(--text-main)' }}>
                {item.author}
              </div>
              <div className="text-xs font-medium" style={{ color: 'var(--brand-accent)' }}>
                {item.role}
              </div>
            </footer>
          </blockquote>
        ))}
      </div>
    </section>
  );
}
