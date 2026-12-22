import { forwardRef } from 'react';
import { Link, LinkProps, useLocation } from 'react-router-dom';
import { eligibleClubs, type Service } from 'src/sections/clubs/whatsapp-routing';
import { getCampaignSearch } from '../campaign-search';

interface InquiryInfoLinkProps extends Omit<LinkProps, 'to'> {
  href: '/clubs' | '/personal-training' | '/membership' | '/pilates-performer' | '/timetable';
  service?: Service;
}

const InquiryInfoLink = forwardRef<HTMLAnchorElement, InquiryInfoLinkProps>(({ href, service, ...props }, ref) => {
  const { search } = useLocation();

  const campaign = new URLSearchParams(getCampaignSearch(search));
  if (service) {
    campaign.set('service', service);
    const club = new URLSearchParams(search).get('club');
    if (href === '/clubs' && club && eligibleClubs(service).some(contact => contact.key === club)) campaign.set('club', club);
  }

  return (
    <Link
      ref={ref}
      to={{ pathname: href, search: campaign.toString(), hash: service ? 'club-inquiry' : '' }}
      {...props}
    />
  );
});

export default InquiryInfoLink;
