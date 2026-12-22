type Notes = Record<string, string>;

interface Payment {
  invoice_id?: string | null;
  subscription_id?: string | null;
}

/** The two Razorpay lookups needed here. */
interface RazorpayLookups {
  invoices: { fetch(id: string): Promise<{ subscription_id?: string | null }> };
  subscriptions: { fetch(id: string): Promise<{ notes?: unknown }> };
}

/**
 * The donor's details for a monthly payment, or null for a one-time payment.
 *
 * Checkout stores these details on the subscription, and Razorpay does not copy them to each
 * monthly payment. A payment names only its invoice, and the invoice names the subscription.
 */
export async function findSubscriptionDetails(payment: Payment, razorpay: RazorpayLookups) {
  if (!payment.subscription_id && !payment.invoice_id) return null;

  try {
    const subscriptionId =
      payment.subscription_id || (await razorpay.invoices.fetch(payment.invoice_id!)).subscription_id;
    if (!subscriptionId) return null;

    const { notes } = await razorpay.subscriptions.fetch(subscriptionId);
    // Razorpay sends an empty list, not an empty object, when there are no notes.
    return { subscriptionId, notes: (notes && !Array.isArray(notes) ? notes : {}) as Notes };
  } catch (error) {
    // Razorpay has no such record, so asking again will not help: save what the payment itself holds.
    const status = (error as { statusCode?: number })?.statusCode;
    if (status === 400 || status === 404) {
      console.error('❌ No subscription found for a Razorpay invoice payment:', error);
      return null;
    }
    // Anything else may pass. Failing here makes Razorpay send the event again.
    throw error;
  }
}
