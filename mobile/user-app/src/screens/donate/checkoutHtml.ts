import type { DonorForm, Mode } from './causes';

interface Checkout {
  key: string;
  amount: number;
  mode: Mode;
  orderId?: string;
  subscriptionId?: string;
  form: DonorForm;
  causeTitle: string;
  waiting: string;
  colors: { page: string; text: string; brand: string };
}

/** The page that opens Razorpay's own payment sheet and reports back to the app. */
export function checkoutHtml({ key, amount, mode, orderId, subscriptionId, form, causeTitle, waiting, colors }: Checkout) {
  // "<" must not reach the page as markup, whatever a name or title contains.
  const js = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
  const html = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const options = {
    key,
    amount: Math.round(amount * 100),
    currency: 'INR',
    name: 'Swami Avdheshanand G',
    description: mode === 'subscription' ? 'Monthly Seva Donation' : 'One-Time Donation',
    prefill: { name: form.fullName, email: form.email, contact: form.mobile },
    notes: { campaignTitle: causeTitle, donationType: mode },
    theme: { color: colors.brand },
    ...(mode === 'subscription' ? { subscription_id: subscriptionId ?? '' } : { order_id: orderId ?? '' }),
  };

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
        background: ${colors.page}; color: ${colors.text}; font: 17px/1.5 sans-serif; text-align: center; }
      p { margin: 0 32px; }
    </style>
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  </head>
  <body>
    <p>${html(waiting)}</p>
    <script>
      (function () {
        const send = (type, payload) => window.ReactNativeWebView.postMessage(JSON.stringify({ type, payload }));
        try {
          const options = ${js(options)};
          options.handler = (response) => send('success', response);
          options.modal = { ondismiss: () => send('dismissed') };
          const razorpay = new Razorpay(options);
          razorpay.on('payment.failed', (response) => send('failed', response.error || {}));
          razorpay.open();
        } catch (error) {
          send('failed', {});
        }
      })();
    </script>
  </body>
</html>`;
}
