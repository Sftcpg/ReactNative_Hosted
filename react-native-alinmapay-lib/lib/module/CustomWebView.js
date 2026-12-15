"use strict";

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { jsx as _jsx } from "react/jsx-runtime";
const CustomWebView = ({
  url
}) => {
  return /*#__PURE__*/_jsx(View, {
    style: styles.container,
    children: /*#__PURE__*/_jsx(WebView, {
      source: {
        uri: url
      },
      style: styles.webview
    })
  });
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  webview: {
    flex: 1
  }
});
export default CustomWebView;
//# sourceMappingURL=CustomWebView.js.map