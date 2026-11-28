export interface PaymentInitRequest {
  orderNumber: string;
  amountXof: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  paymentMethod: 'cash_on_delivery' | 'wave' | 'orange_money' | 'free_money';
  appBaseUrl: string;
}

export interface PaymentInitResult {
  ok: boolean;
  gatewayStatus: 'pending' | 'awaiting_gateway' | 'paid' | 'failed';
  redirectUrl?: string;
  paymentReference?: string;
  errorCode?: string;
  errorMessage?: string;
}

export async function initiateSenegalPayment(
  params: PaymentInitRequest
): Promise<PaymentInitResult> {
  if (params.paymentMethod === 'cash_on_delivery') {
    return {
      ok: true,
      gatewayStatus: 'pending',
      paymentReference: `COD-${params.orderNumber}`,
    };
  }

  if (params.paymentMethod === 'wave') {
    const apiKey = process.env.WAVE_API_KEY?.trim();
    if (!apiKey) {
      return {
        ok: false,
        gatewayStatus: 'failed',
        errorCode: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
        errorMessage:
          "L'API Wave Business (WAVE_API_KEY) n'est pas encore configurée sur le serveur. Veuillez choisir le paiement à la livraison ou contacter un conseiller TITECH sur WhatsApp.",
      };
    }

    const response = await fetch('https://api.wave.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: String(params.amountXof),
        currency: 'XOF',
        client_reference: params.orderNumber,
        success_url: `${params.appBaseUrl}/suivi?order=${encodeURIComponent(params.orderNumber)}&payment=success`,
        error_url: `${params.appBaseUrl}/suivi?order=${encodeURIComponent(params.orderNumber)}&payment=error`,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return {
        ok: false,
        gatewayStatus: 'failed',
        errorCode: 'WAVE_API_ERROR',
        errorMessage: `Erreur prestataire Wave (${response.status}): ${errText || 'Impossible de créer la session.'}`,
      };
    }

    const data = (await response.json()) as {
      id?: string;
      wave_launch_url?: string;
    };

    if (!data.wave_launch_url) {
      return {
        ok: false,
        gatewayStatus: 'failed',
        errorCode: 'WAVE_INVALID_RESPONSE',
        errorMessage: 'Réponse Wave invalide : URL de paiement absente.',
      };
    }

    return {
      ok: true,
      gatewayStatus: 'awaiting_gateway',
      redirectUrl: data.wave_launch_url,
      paymentReference: data.id || params.orderNumber,
    };
  }

  if (params.paymentMethod === 'orange_money') {
    const clientId = process.env.ORANGE_MONEY_CLIENT_ID?.trim();
    const clientSecret = process.env.ORANGE_MONEY_CLIENT_SECRET?.trim();
    const merchantKey = process.env.ORANGE_MONEY_MERCHANT_KEY?.trim();

    if (!clientId || !clientSecret || !merchantKey) {
      return {
        ok: false,
        gatewayStatus: 'failed',
        errorCode: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
        errorMessage:
          "L'API Orange Money Sénégal (ORANGE_MONEY_CLIENT_ID, ORANGE_MONEY_CLIENT_SECRET, ORANGE_MONEY_MERCHANT_KEY) n'est pas configurée sur le serveur. Veuillez sélectionner le paiement à la livraison ou commander via WhatsApp.",
      };
    }

    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
      'base64'
    );
    const tokenRes = await fetch('https://api.orange.com/oauth/v3/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (!tokenRes.ok) {
      return {
        ok: false,
        gatewayStatus: 'failed',
        errorCode: 'ORANGE_AUTH_ERROR',
        errorMessage:
          "Impossible d'obtenir le jeton OAuth Orange Money. Vérifiez les identifiants marchands.",
      };
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return {
        ok: false,
        gatewayStatus: 'failed',
        errorCode: 'ORANGE_AUTH_ERROR',
        errorMessage: 'Jeton Orange Money manquant.',
      };
    }

    const payRes = await fetch(
      'https://api.orange.com/orange-money-webpay/sn/v1/webpayment',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenJson.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          merchant_key: merchantKey,
          currency: 'XOF',
          order_id: params.orderNumber,
          amount: params.amountXof,
          return_url: `${params.appBaseUrl}/suivi?order=${encodeURIComponent(params.orderNumber)}&payment=success`,
          cancel_url: `${params.appBaseUrl}/suivi?order=${encodeURIComponent(params.orderNumber)}&payment=cancelled`,
          notif_url: `${params.appBaseUrl}/api/payments/webhook/orange`,
          lang: 'fr',
          reference: `TITECH-${params.orderNumber}`,
        }),
      }
    );

    if (!payRes.ok) {
      return {
        ok: false,
        gatewayStatus: 'failed',
        errorCode: 'ORANGE_WEBPAY_ERROR',
        errorMessage: `Erreur Orange Money WebPay (${payRes.status}).`,
      };
    }

    const payJson = (await payRes.json()) as {
      payment_url?: string;
      pay_token?: string;
    };
    if (!payJson.payment_url) {
      return {
        ok: false,
        gatewayStatus: 'failed',
        errorCode: 'ORANGE_INVALID_RESPONSE',
        errorMessage: 'URL de paiement Orange Money absente.',
      };
    }

    return {
      ok: true,
      gatewayStatus: 'awaiting_gateway',
      redirectUrl: payJson.payment_url,
      paymentReference: payJson.pay_token || params.orderNumber,
    };
  }

  // Free Money via PayTech Senegal API
  const paytechKey = process.env.PAYTECH_API_KEY?.trim();
  const paytechSecret = process.env.PAYTECH_API_SECRET?.trim();
  if (!paytechKey || !paytechSecret) {
    return {
      ok: false,
      gatewayStatus: 'failed',
      errorCode: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
      errorMessage:
        "L'API Free Money / PayTech (PAYTECH_API_KEY, PAYTECH_API_SECRET) n'est pas configurée sur le serveur. Veuillez utiliser le paiement à la livraison ou contacter un conseiller WhatsApp.",
    };
  }

  const ptRes = await fetch('https://paytech.sn/api/payment/request-payment', {
    method: 'POST',
    headers: {
      API_KEY: paytechKey,
      API_SECRET: paytechSecret,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      item_name: `Commande TITECH ${params.orderNumber}`,
      item_price: params.amountXof,
      currency: 'XOF',
      ref_command: params.orderNumber,
      command_name: `TITECH ${params.orderNumber} - ${params.customerName}`,
      env: 'prod',
      ipn_url: `${params.appBaseUrl}/api/payments/webhook/paytech`,
      success_url: `${params.appBaseUrl}/suivi?order=${encodeURIComponent(params.orderNumber)}&payment=success`,
      cancel_url: `${params.appBaseUrl}/suivi?order=${encodeURIComponent(params.orderNumber)}&payment=cancelled`,
      target_payment: 'Free Money',
    }),
  });

  if (!ptRes.ok) {
    return {
      ok: false,
      gatewayStatus: 'failed',
      errorCode: 'PAYTECH_API_ERROR',
      errorMessage: `Erreur PayTech / Free Money (${ptRes.status}).`,
    };
  }

  const ptJson = (await ptRes.json()) as {
    success?: number;
    redirect_url?: string;
    token?: string;
  };
  if (ptJson.success !== 1 || !ptJson.redirect_url) {
    return {
      ok: false,
      gatewayStatus: 'failed',
      errorCode: 'PAYTECH_INVALID_RESPONSE',
      errorMessage: 'Impossible de générer le lien Free Money via PayTech.',
    };
  }

  return {
    ok: true,
    gatewayStatus: 'awaiting_gateway',
    redirectUrl: ptJson.redirect_url,
    paymentReference: ptJson.token || params.orderNumber,
  };
}
