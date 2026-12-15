import React, { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';
import CryptoJS from 'crypto-js';
import DeviceInfo from 'react-native-device-info';

interface HostedPluginProps {
  data: string | null | undefined;
  onClose: (result: any) => void;
}

const HostedPlugin: React.FC<HostedPluginProps> = ({ data, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [showWebView, setShowWebView] = useState(true);
  const [paymentUrl, setPaymentUrl] = useState('');
  const [paymentResult, setPaymentResult] = useState<any>(null);
  const [publicIp, setPublicIp] = useState('');
  const [ipFetched, setIpFetched] = useState(false);

  /* -------------------- MEMOIZED REQUEST DATA -------------------- */
  const requestData = useMemo(() => {
    try {
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }, [data]);

  /* -------------------- FETCH PUBLIC IP -------------------- */
  useEffect(() => {
    let mounted = true;

    const fetchPublicIp = async () => {
      try {
        const res = await fetch('https://api.ipify.org?format=json');
        const json = await res.json();
        if (mounted) setPublicIp(json.ip);
      } catch {
        if (mounted) setPublicIp('0.0.0.0');
      } finally {
        if (mounted) setIpFetched(true);
      }
    };

    fetchPublicIp();

    return () => {
      mounted = false;
    };
  }, []);

  /* -------------------- PAYMENT API CALL (RUNS ONCE) -------------------- */
  useEffect(() => {
    if (!ipFetched || !requestData) return;

    let cancelled = false;

    const fetchPayment = async () => {
      try {
        const txnDetails =
          `${requestData.trackid}|${requestData.terminalId}|${requestData.password}|` +
          `${requestData.merchantkey}|${requestData.amount}|${requestData.currency}`;

        const signature = CryptoJS.SHA256(txnDetails).toString(
          CryptoJS.enc.Hex
        );

        const paymentRequest = {
          terminalId: requestData.terminalId,
          paymentType: requestData.action,
          merchantIp: publicIp || '0.0.0.0',
          password: requestData.password,
          amount: requestData.amount,
          signature,
          currency: requestData.currency,
          customerIp: publicIp,
          referenceId: requestData.transactionId,
          country: requestData.country,
          customer: {
            customerEmail: requestData.email,
            billingAddressStreet: requestData.city,
            billingAddressCity: requestData.city,
            billingAddressState: requestData.state,
            billingAddressPostalCode: requestData.zipcode,
            billingAddressCountry: requestData.country,
          },
          tokenization: {
            cardToken: requestData.cardtoken,
            operation: requestData.tokenizationType,
          },
          order: {
            orderId: requestData.trackid,
            description: 'Purchase of product',
          },
          additionalDetails: {
            userData: requestData.metadata,
          },
          deviceInfo: {
            pluginName: 'React Native',
            pluginVersion: '1.0.0',
            devicePlatform: DeviceInfo.getSystemName(),
            deviceModel: DeviceInfo.getModel(),
          },
        };

        console.log('PAYMENT REQUEST:', paymentRequest);

        const response = await fetch(requestData.requestUrl, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(paymentRequest),
        });

        const result = await response.json();
console.log('PAYMENT result:', result);
        if (!cancelled) {
          setPaymentResult(result);
        }
      } catch (e) {
        if (!cancelled) {
          onClose({ error: 'Payment request failed' });
          setShowWebView(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchPayment();

    return () => {
      cancelled = true;
    };
  }, [ipFetched, publicIp, requestData, onClose]);

  /* -------------------- HANDLE PAYMENT RESPONSE -------------------- */
  useEffect(() => {
    if (!paymentResult) return;

    if (paymentResult.responseCode === '001') {
      const linkUrl = paymentResult.paymentLink?.linkUrl;
      const transactionId = paymentResult.transactionId;
      setPaymentUrl(`${linkUrl}${transactionId}`);
    } else {
      console.log('PAYMENT result:', paymentResult);
      onClose(JSON.stringify(paymentResult));
      setShowWebView(false);
    }
  }, [paymentResult, onClose]);

  /* -------------------- UI -------------------- */
  if (loading) {
    return (
      <SafeAreaView>
        <View>
          <Text>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {showWebView && paymentUrl !== '' && (
        <WebView
          originWhitelist={['*']}
          source={{ uri: paymentUrl }}
          javaScriptEnabled
          domStorageEnabled
          mixedContentMode="always"
          style={{ flex: 1 }}
          onNavigationStateChange={(navState) => {
            if (!navState.url || !navState.url.includes('?data=')) return;

            const urlParts = navState.url.split('?');
            if (urlParts.length < 2) return;

            const params = new URLSearchParams(urlParts[1]);
            const encoded = params.get('data');
            if (!encoded) return;

            const decoded = decodeURIComponent(encoded);
            const decrypted = decryptAES256ECB(
              decoded,
              requestData.merchantkey
            );

            if (decrypted) {
              onClose(decrypted);
              setShowWebView(false);
            }
          }}
        />
      )}
    </SafeAreaView>
  );
};

/* -------------------- AES DECRYPT -------------------- */
const decryptAES256ECB = (ciphertext: string, secretKey: string) => {
  try {
    const key = CryptoJS.enc.Hex.parse(secretKey);
    const decrypted = CryptoJS.AES.decrypt(ciphertext, key, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7,
    });
    return CryptoJS.enc.Utf8.stringify(decrypted);
  } catch {
    return null;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default HostedPlugin;
