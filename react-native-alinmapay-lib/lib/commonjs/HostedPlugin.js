"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = void 0;
var _react = _interopRequireWildcard(require("react"));
var _reactNative = require("react-native");
var _reactNativeSafeAreaContext = require("react-native-safe-area-context");
var _reactNativeWebview = _interopRequireDefault(require("react-native-webview"));
var _cryptoJs = _interopRequireDefault(require("crypto-js"));
var _reactNativeDeviceInfo = _interopRequireDefault(require("react-native-device-info"));
var _jsxRuntime = require("react/jsx-runtime");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); }
const HostedPlugin = ({
  data,
  onClose
}) => {
  const [loading, setLoading] = (0, _react.useState)(true);
  const [showWebView, setShowWebView] = (0, _react.useState)(true);
  const [paymentUrl, setPaymentUrl] = (0, _react.useState)('');
  const [paymentResult, setPaymentResult] = (0, _react.useState)(null);
  const [publicIp, setPublicIp] = (0, _react.useState)('');
  const [ipFetched, setIpFetched] = (0, _react.useState)(false);

  /* -------------------- MEMOIZED REQUEST DATA -------------------- */
  const requestData = (0, _react.useMemo)(() => {
    try {
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }, [data]);

  /* -------------------- FETCH PUBLIC IP -------------------- */
  (0, _react.useEffect)(() => {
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
  (0, _react.useEffect)(() => {
    if (!ipFetched || !requestData) return;
    let cancelled = false;
    const fetchPayment = async () => {
      try {
        const txnDetails = `${requestData.trackid}|${requestData.terminalId}|${requestData.password}|` + `${requestData.merchantkey}|${requestData.amount}|${requestData.currency}`;
        const signature = _cryptoJs.default.SHA256(txnDetails).toString(_cryptoJs.default.enc.Hex);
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
            billingAddressCountry: requestData.country
          },
          tokenization: {
            cardToken: requestData.cardtoken,
            operation: requestData.tokenizationType
          },
          order: {
            orderId: requestData.trackid,
            description: 'Purchase of product'
          },
          additionalDetails: {
            userData: requestData.metadata
          },
          deviceInfo: {
            pluginName: 'React Native',
            pluginVersion: '3.0.3',
            devicePlatform: _reactNativeDeviceInfo.default.getSystemName(),
            deviceModel: _reactNativeDeviceInfo.default.getModel()
          }
        };
        console.log('PAYMENT REQUEST:', paymentRequest);
        const response = await fetch(requestData.requestUrl, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(paymentRequest)
        });
        const result = await response.json();
        console.log('PAYMENT result:', result);
        if (!cancelled) {
          setPaymentResult(result);
        }
      } catch (e) {
        if (!cancelled) {
          onClose({
            error: 'Payment request failed'
          });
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
  (0, _react.useEffect)(() => {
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
    return /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeSafeAreaContext.SafeAreaView, {
      children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.View, {
        children: /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNative.Text, {
          children: "Loading..."
        })
      })
    });
  }
  return /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeSafeAreaContext.SafeAreaView, {
    style: styles.container,
    children: showWebView && paymentUrl !== '' && /*#__PURE__*/(0, _jsxRuntime.jsx)(_reactNativeWebview.default, {
      originWhitelist: ['*'],
      source: {
        uri: paymentUrl
      },
      javaScriptEnabled: true,
      domStorageEnabled: true,
      mixedContentMode: "always",
      style: {
        flex: 1
      },
      onNavigationStateChange: navState => {
        if (!navState.url || !navState.url.includes('?data=')) return;
        const urlParts = navState.url.split('?');
        if (urlParts.length < 2) return;
        const params = new URLSearchParams(urlParts[1]);
        const encoded = params.get('data');
        if (!encoded) return;
        const decoded = decodeURIComponent(encoded);
        const decrypted = decryptAES256ECB(decoded, requestData.merchantkey);
        if (decrypted) {
          onClose(decrypted);
          setShowWebView(false);
        }
      }
    })
  });
};

/* -------------------- AES DECRYPT -------------------- */
const decryptAES256ECB = (ciphertext, secretKey) => {
  try {
    const key = _cryptoJs.default.enc.Hex.parse(secretKey);
    const decrypted = _cryptoJs.default.AES.decrypt(ciphertext, key, {
      mode: _cryptoJs.default.mode.ECB,
      padding: _cryptoJs.default.pad.Pkcs7
    });
    return _cryptoJs.default.enc.Utf8.stringify(decrypted);
  } catch {
    return null;
  }
};
const styles = _reactNative.StyleSheet.create({
  container: {
    flex: 1
  }
});
var _default = exports.default = HostedPlugin;
//# sourceMappingURL=HostedPlugin.js.map