import  { useEffect } from 'react';
import { Platform, NativeModules } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import CryptoJS from 'crypto-js';

const { Applepay } = NativeModules;

const normalizeRequestUrl = (value: unknown): string => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('Apple Pay request URL is missing');
  }

  // Avoid accepting copied/escaped URL strings such as `https\\://...\\`.
  const url = value.trim().replace(/\\/g, '').replace(/\\+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Apple Pay request URL is invalid: ${JSON.stringify(value)}`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Apple Pay request URL must use HTTPS');
  }

  return parsed.toString().replace(/\/+$/, '');
};

const postPaymentRequest = async (url: string, body: string): Promise<Response> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    return await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache',
        Connection: 'close',
        'Content-Type': 'application/json',
        'User-Agent': 'PostmanRuntime/7.43.0',
      },
      body,
      signal: controller.signal,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Could not connect to Apple Pay payment endpoint ${url}: ${detail}`
    );
  } finally {
    clearTimeout(timeout);
  }
};

const ApplePayComponent = ({
  data,
  onClose,
}: {
  data: any;            
  onClose: (result: any) => void;
}) => {
  useEffect(() => {
    let cancelled = false;     
    
    const startApplePay = async () => {
     if (!data) {
      onClose({ error: 'Apple Pay data missing' });
      return;
    }

    if (Platform.OS === 'android') {
      onClose({ error: 'Apple Pay is not supported on Android' });
      return;
    }
    Applepay.createApplePayToken(
      data.merchantIdentifier,
      data.amount,
      'label',
      async (err: any, token: any) => {
          if (err) {
        console.error('APPLE PAY TOKEN EXCEPTION:', err);
            onClose({ error: err });
            return;
          }
        try {
            const parsedApplePayToken: unknown =
              typeof token === 'string' ? JSON.parse(token) : token;
            const applePayToken =
              parsedApplePayToken !== null &&
              typeof parsedApplePayToken === 'object' &&
              'paymentToken' in parsedApplePayToken
                ? parsedApplePayToken.paymentToken
                : parsedApplePayToken;
            const txnDetails =
              `${data.trackid}|${data.terminalId}|${data.password}|` +
              `${data.merchantkey}|${data.amount}|${data.currency}`;

            const signature = CryptoJS.SHA256(txnDetails).toString(
              CryptoJS.enc.Hex
            );
        const requestUrl = normalizeRequestUrl(data.requestUrl);
        console.log('APPLE PAY Request URL ', requestUrl);
         const paymentRequest = {
          terminalId: data.terminalId,
          paymentType: data.action,
          merchantIp:  '0.0.0.0',
          password: data.password,
          amount: data.amount,
          signature,
          currency: data.currency,
          customerIp: '0.0.0.0',
       
          country: data.country,
          customer: {
            customerEmail: data.email,
            billingAddressStreet: data.city,
            billingAddressCity: data.city,
            billingAddressState: data.state,
            billingAddressPostalCode: data.zipcode,
            billingAddressCountry: data.country,
          },
         

          paymentInstrument: 
          {
            paymentMethod: "APPLEPAY"
          },

          paymentToken: applePayToken,

          order: {
            orderId: data.trackid,
            description: 'Purchase of product',
          },
          additionalDetails: {
            userData: data.metadata,
          },
          deviceInfo: {
            pluginName: 'React Native',
            pluginVersion: '1.0.0',
            devicePlatform: DeviceInfo.getSystemName(),
            deviceModel: DeviceInfo.getModel(),
          },
        };

        console.log(
          'PAYMENT REQUEST1:',
          JSON.stringify(paymentRequest)
        );
        const paymentRequestBody = JSON.stringify(paymentRequest);
        const paymentRequestHash = CryptoJS.SHA256(paymentRequestBody).toString(
          CryptoJS.enc.Hex
        );

        console.log('PAYMENT REQUEST URL:', requestUrl);
        console.log('PAYMENT REQUEST BODY LENGTH:', paymentRequestBody.length);
        console.log('PAYMENT REQUEST BODY SHA256:', paymentRequestHash);

        const response = await postPaymentRequest(
          requestUrl,
          paymentRequestBody
        );
        console.log(
          'PAYMENT RESPONSE STATUS:',
          response.status,
          response.statusText
        );
        const responseText = await response.text();
        let result: unknown;
        try {
          result = JSON.parse(responseText);
        } catch (error) {
          result = { rawResponse: responseText };
        }
        console.log('PAYMENT RESPONSE:', JSON.stringify(result));
        if (!response.ok) {
          throw new Error(
            `Payment endpoint returned HTTP ${response.status}: ${responseText}`
          );
        }
       if (!cancelled) {
              onClose(result);
            }
          } catch (e) {
            console.error('PAYMENT EXCEPTION:', e);
             console.log('========== NETWORK EXCEPTION ==========');
  console.log('ERROR OBJECT:', e);
  // console.log('ERROR NAME:', e?.);
  // console.log('ERROR MESSAGE:', e?.message);
  // console.log('ERROR STACK:', e?.stack);
  console.log('=======================================');
            if (!cancelled) {
              onClose({
                error: e instanceof Error ? e.message : 'Payment request failed',
              });
            }
          }
        }
      );
    };

    startApplePay().catch((error: unknown) => {
      console.error('APPLE PAY EXCEPTION:', error);
      if (!cancelled) {
        onClose({ error: 'Payment request failed' });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [data, onClose]);

  return null;
};


export default ApplePayComponent;


Apple Pay Result:{ authCode: '810366',
  transactionDateTime: 'December 14, 2026 2:05 PM',
  signature: '24136a5244e5932b27fb17738e14c782b491160a2dcb0d313205878debc5ce12',
  terminalId: 'TER5392572',
  additionalDetails: { userData: '{entry1:entry1}' },
  transactionId: '2634814846147643993',
  amountDetails: { amount: '1.00', originalAmount: '1.00' },
  responseCode: '000',
  rrn: '634811218106',
  result: 'SUCCESS',
  orderDetails: { orderId: 'ABC001', description: 'Purchase of product' },
  responseDescription: 'Transaction Successful',
  cardDetails: { maskedCard: '506968XXXXXX4146', cardBrand: 'MADA' },
  paymentMethod: 'APPLEPAY' }

// {"authCode":"695661","transactionDateTime":"December 14, 2026 2:33 PM","signature":"bee9ab25a17be575322ce0887a9201fd1c70068b1d02971b290e24df8a9f7ec7","terminalId":"TER5392572","additionalDetails":{"userData":"{entry1:entry1}"},"transactionId":"2634814949473563550","amountDetails":{"amount":"1.00","originalAmount":"1.00"},"responseCode":"000","rrn":"634811211863","result":"SUCCESS","orderDetails":{"orderId":"ABC001","description":"Purchase of product"},"responseDescription":"Transaction Successful","cardDetails":{"maskedCard":"506968XXXXXX4146","cardBrand":"MADA"},"paymentMethod":"APPLEPAY"}
// {"authCode":"824422","transactionDateTime":"December 14, 2026 2:36 PM","signature":"17344977f4a015f0490ed8f409b5e1cec52201cfab53770468e0b9221181fba7","terminalId":"TER5392572","additionalDetails":{"userData":"{entry1:entry1}"},"transactionId":"2634814860378961008","amountDetails":{"amount":"1.00","originalAmount":"1.00"},"responseCode":"000","rrn":"634811210834","result":"SUCCESS","orderDetails":{"orderId":"ABC001","description":"Purchase of product"},"responseDescription":"Transaction Successful","cardDetails":{"maskedCard":"506968XXXXXX4146","cardBrand":"MADA"},"paymentMethod":"APPLEPAY"}
// {"transactionDateTime":"December 14, 2026 2:38 PM","signature":"d66cef423fa5f858772942a3a2a030881dd967ac25fefd305e488fee52f76dad","terminalId":"TER5392572","additionalDetails":{"userData":"{entry1:entry1}"},"transactionId":"2634814624888750272","amountDetails":{"amount":"1.00","originalAmount":"1.00"},"responseCode":"551","rrn":"634811212885","result":"FAILURE","orderDetails":{"orderId":"ABC001","description":"Purchase of product"},"responseDescription":"Insufficient funds (Client to Contact Bank)","cardDetails":{"maskedCard":"506968XXXXXX4146","cardBrand":"MADA"},"paymentMethod":"APPLEPAY"}