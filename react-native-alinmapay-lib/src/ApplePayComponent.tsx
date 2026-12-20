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


Apple Pay Result:{ authCode: '',
  transactionDateTime: 'December 14, 2026 2:05 PM',
  signature: '',
  terminalId: '',
  additionalDetails: { userData: '{entry1:entry1}' },
  transactionId: '',
  amountDetails: { amount: '1.00', originalAmount: '1.00' },
  responseCode: '000',
  rrn: '',
  result: 'SUCCESS',
  orderDetails: { orderId: '', description: 'Purchase of product' },
  responseDescription: 'Transaction Successful',
  cardDetails: { maskedCard: '', cardBrand: 'MADA' },
  paymentMethod: 'APPLEPAY' }
