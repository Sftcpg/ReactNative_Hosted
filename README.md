# AlinmaPay React Native SDK

The **AlinmaPay React Native SDK** enables merchants to securely
integrate payment functionality into their Android and iOS mobile
applications.

The SDK provides a seamless payment experience while handling payment
processing, transaction security, and integration complexity.

It supports multiple payment methods and transaction operations,
including card payments, Apple Pay, card tokenization, refunds, voids,
and transaction inquiries.

## Table of Contents

-   [Features](#features)
-   [Version History](#version-history)
-   [Requirements](#requirements)
-   [Prerequisites](#prerequisites)
-   [Merchant Credentials](#merchant-credentials)
-   [Installation](#installation)
-   [Hosted Payment Integration](#hosted-payment-integration)
-   [Apple Pay Integration](#apple-pay-integration)
-   [Supported Payment Operations](#supported-payment-operations)
-   [API Documentation](#api-documentation)

## Features

-   Accept credit and debit card payments.
-   Support Apple Pay payments (iOS only).
-   Initiate refunds and void transactions.
-   Manage card tokenization (Add, Update, Delete).
-   Perform transaction inquiries.
-   Support token-based payments.
-   Support authorization and pre-authorization transactions.

## Version History

  Version   Details of Change   Changed Sections        Date
  --------- ------------------- ----------------------- -------------
  3.0.3     Base Version        Initial documentation   25-Feb-2026

## Requirements

### Compatibility and Dependencies

  Component                 Specification
  ------------------------- --------------------
  Development Environment   Visual Studio Code
  React Native              0.83.1
  Node.js                   20.19.4
  Android Gradle Plugin     9.0.0
  Android SDK               API 36
  Minimum Android API       API 21
  Maximum Android API       API 36
  iOS Deployment Target     26.1
  Xcode                     14+

### Dependencies

The SDK uses React Native dependencies and native platform libraries.
Ensure all required dependencies are installed before proceeding with
the integration.

## Prerequisites

Before starting the integration, ensure that:

1.  You have created a merchant account on the AlinmaPay Merchant
    Portal.
2.  You have obtained the required merchant credentials.
3.  Your development environment meets the compatibility requirements.
4.  You have access to the AlinmaPay Service URL.

## Merchant Credentials

The following credentials are required to initialize transactions.

  -----------------------------------------------------------------------
  Attribute                           Description
  ----------------------------------- -----------------------------------
  Terminal ID                         A unique terminal identifier issued
                                      for your merchant account.

  Terminal Password                   A secure password issued for your
                                      terminal.

  Merchant Key                        A secret key used for request and
                                      response hashing. This must be kept
                                      confidential.
  -----------------------------------------------------------------------

> **Security Note:** Never expose your terminal password or merchant key
> in publicly accessible source code or repositories.

## Installation

### Local Development Installation Using Yalc

The SDK is distributed locally using `yalc` instead of the public npm
registry.

**Step 1: Publish the SDK locally**

From the SDK project directory, execute:

``` bash
yalc publish
```

**Step 2: Add the SDK to your React Native application**

``` bash
yalc add react-native-alinmapay-lib
```

**Step 3: Install dependencies**

``` bash
npm install
```

**Step 4: Install iOS CocoaPods dependencies**

``` bash
cd ios
pod install
```

Return to the project root directory after completing the installation.

## Hosted Payment Integration

### Import SDK Components

Import the required components into your React Native application:

``` javascript
import {
  HostedPlugin,
  ApplePayComponent
} from 'react-native-alinmapay-lib';
```

### Initialize the Hosted Payment Request

The Hosted Plugin expects the transaction request as a JSON string.

``` javascript
const appReq = JSON.stringify({
  country: "SA",
  firstName: "John",
  lastName: "Doe",
  address: "",
  city: "",
  state: "",
  zipcode: "",
  phoneno: "",
  email: "customer@example.com",
  responseurl: "",
  trackid: "ORDER123456",
  currency: "SAR",
  amount: "1.00",
  cardtoken: "",
  metadata: "",
  terminalId: "<TERMINAL_ID>",
  transactionId: "",
  password: "<TERMINAL_PASSWORD>",
  merchantkey: "<MERCHANT_KEY>",
  action: "1",
  tokenizationType: "",
  requestUrl: "<SERVICE_URL>"
});
```

### Metadata Parameter

The metadata parameter allows merchants to pass additional
transaction-related information.

Example:

``` json
{
  "additionalDetails": {
    "userData": "{\"entryone\":\"abc\",\"entrytwo\":\"def\",\"entrythree\":\"xyz\"}"
  }
}
```

### Render the Hosted Plugin

Use the `HostedPlugin` component to initiate the payment experience.

``` jsx
<HostedPlugin
  data={appReq}
  onClose={handleHostedResult}
/>
```

### Handle the Payment Response

The `onClose` callback returns the transaction result from the SDK.

``` javascript
const handleHostedResult = (result) => {
  console.log('Payment Result:', result);

  navigation.navigate('Receipt', {
    resultData: result
  });
};
```

The merchant application can process the returned result and display the
appropriate transaction status to the customer.

## Apple Pay Integration

Apple Pay is supported on iOS devices through the native Apple Pay
payment sheet.

### Apple Pay Configuration

Initialize the Apple Pay request object:

``` javascript
const applePayData = {
  amount: "1.00",
  currency: "SAR",
  trackid: "ORDER123456",
  terminalId: "<TERMINAL_ID>",
  password: "<TERMINAL_PASSWORD>",
  merchantkey: "<MERCHANT_KEY>",
  transactionId: "",
  country: "SA",
  email: "customer@example.com",
  city: "",
  state: "",
  zipcode: "",
  metadata: "",
  store_name: "Merchant Store",
  merchantIdentifier: "<APPLE_PAY_MERCHANT_IDENTIFIER>",
  requestUrl: "<SERVICE_URL>"
};
```

### Render Apple Pay

Use the `ApplePayComponent` component to launch the native Apple Pay
payment sheet.

``` jsx
<ApplePayComponent
  data={applePayData}
  onClose={handleApplePayResult}
/>
```

### Handle Apple Pay Response

``` javascript
const handleApplePayResult = (result) => {
  console.log('Apple Pay Result:', result);
};
```

The callback returns the transaction result received from the SDK.

> **Note:** Apple Pay integration requires the appropriate Apple
> Developer Merchant ID configuration and Apple Pay capability enabled
> in the iOS application.

## Supported Payment Operations

The AlinmaPay React Native SDK supports the following payment
operations:

  -----------------------------------------------------------------------
  Payment Operation                   Description
  ----------------------------------- -----------------------------------
  Purchase                            Initiates a payment transaction

  Authorization                       Authorizes a transaction amount

  Void Purchase                       Reverses a purchase transaction

  Void Authorization                  Cancels an authorization

  Refund                              Initiates a refund against an
                                      eligible transaction

  Void Refund                         Reverses a refund transaction

  Tokenization - Add                  Registers a card token

  Tokenization - Update               Updates card token information

  Tokenization - Delete               Deletes a stored card token

  Transaction Inquiry                 Retrieves transaction details and
                                      status

  Purchase with Token                 Initiates a payment using a stored
                                      card token

  Pre-Authorization with Token        Initiates pre-authorization using a
                                      stored card token

  Apple Pay                           Accepts payments using Apple Pay
  -----------------------------------------------------------------------

## API Documentation

Detailed API request and response specifications are provided in a
separate API Specification document.

The following documents are available on the AlinmaPay Merchant Portal:

**Navigation:** `Developer → API Keys → Developer Integration Guide`

Available documents:

1.  **API Specification Document** -- Detailed request and response
    formats with sample requests and responses.
2.  **Response Code List** -- Supported response codes and their
    descriptions.

Merchants should refer to these documents for detailed API-level
integration requirements.

------------------------------------------------------------------------

**AlinmaPay -- Payment Gateway Integration Kit**

-   **Document Version:** 3.0.3
-   **Last Updated:** 25 February 2026
