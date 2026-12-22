import { Linking } from 'react-native';

const open = (url: string) => { Linking.openURL(url).catch(() => {}); };

export const ASHRAM = {
  address: 'Harihar Ashram, Kankhal\nHaridwar, Uttarakhand, India',
  phone: '+91 94101 60022',
  email: 'office@avdheshanandg.org',
  website: 'www.avdheshanandg.org',
  open,
};

export const openAddress = () =>
  open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Harihar Ashram, Kankhal, Haridwar, Uttarakhand')}`);
