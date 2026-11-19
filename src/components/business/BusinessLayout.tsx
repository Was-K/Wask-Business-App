import React, { useState } from 'react';
import type { ReactNode } from 'react';
import { BusinessSidebar } from './BusinessSidebar';
import { BusinessHeader } from './BusinessHeader';

interface BusinessLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

export const BusinessLayout: React.FC<BusinessLayoutProps> = ({
  children,
  title,
  subtitle,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const drawerId = 'business-mobile-nav-drawer';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen">
        <BusinessSidebar
          isCollapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          drawerId={drawerId}
        />

        <div
          className={`flex-1 min-w-0 flex flex-col transition-all duration-200 ${
            isCollapsed ? 'lg:ml-20' : 'lg:ml-64'
          }`}
        >
          <BusinessHeader
            title={title}
            subtitle={subtitle}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            mobileMenuOpen={mobileMenuOpen}
            drawerId={drawerId}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-full overflow-x-clip">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};
