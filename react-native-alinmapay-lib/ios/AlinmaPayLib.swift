import Foundation
import UIKit
import PassKit
import React

typealias PaymentCompletionHandler = (Bool) -> Void



@objc(Applepay)
class Applepay : NSObject {

  var paymentController: PKPaymentAuthorizationController?
  var paymentSummaryItems = [PKPaymentSummaryItem]()
  var paymentStatus = PKPaymentAuthorizationStatus.failure
  var completionHandler: PaymentCompletionHandler!
  var appleToken : PKPayment?
  var merchantIdentfier : String?
  var label : String?
  var response :RCTResponseSenderBlock?
  var result : PKPaymentAuthorizationResult?
  var amount : String?

 
  var err : PKPaymentAuthorizationResult?

  
  

  @available(iOS 12.1.1, *)
  static let supportedNetworks: [PKPaymentNetwork] = [
      .amex,
      .discover,
      .masterCard,
      .visa,
      .mada,
      .quicPay
  ]
  static let supportedNetworksWithoutMada: [PKPaymentNetwork] = [
      .amex,
      .discover,
      .masterCard,
      .visa,
      .quicPay
  ]
 @objc
func createApplePayToken(_ merchantIdentfier: String,
                         amount: String,
                         label: String,
                        
                         callback: @escaping RCTResponseSenderBlock) {

  self.response = callback
    //  SIMULATOR → RETURN MOCK TOKEN
   #if targetEnvironment(simulator)
        let mockToken: NSDictionary = [
            "paymentData": [
                "version": "EC_v1",
                "data": "SIMULATED_APPLEPAY_DATA",
                "signature": "SIMULATED_SIGNATURE",
                "header": [
                    "ephemeralPublicKey": "SIMULATED_KEY",
                    "publicKeyHash": "SIMULATED_HASH",
                    "transactionId": "SIM_TXN_123456"
                ]
            ],
            "paymentMethod": [
                "displayName": "Visa 4242",
                "network": "Visa",
                "type": "debit"
            ],
            "transactionIdentifier": "SIMULATED_TXN_ID"
        ]

        callback([NSNull(), mockToken])
        return
   #endif

    // ✅ REAL DEVICE → REAL APPLE PAY
    let deviceCanMakePayment = Applepay.applePayStatus()
    if !deviceCanMakePayment {
        callback(["this device does not support applepay"])
        return
    }

    self.merchantIdentfier = merchantIdentfier
    self.label = label
    self.response = callback
    self.amount = amount
  

    self.startPayment()
}

    
  func startPayment() -> Void{
    let total = PKPaymentSummaryItem(label: self.label!, amount: NSDecimalNumber(string: self.amount ?? "0.00"), type: .final)
      paymentSummaryItems = [total]
      let paymentRequest = PKPaymentRequest()
      paymentRequest.paymentSummaryItems = paymentSummaryItems
      paymentRequest.merchantIdentifier = self.merchantIdentfier ?? ""
      paymentRequest.merchantCapabilities = .capability3DS
      paymentRequest.countryCode = "SA"
      paymentRequest.currencyCode = "SAR"
        if #available(iOS 12.1.1, *) {
          paymentRequest.supportedNetworks = Applepay.supportedNetworks
      } else {
          paymentRequest.supportedNetworks = Applepay.supportedNetworksWithoutMada
      }
      
      paymentController = PKPaymentAuthorizationController(paymentRequest: paymentRequest)
      paymentController?.delegate = self
      paymentController?.present(completion: { (presented: Bool) in
          if presented {
              debugPrint("Presented payment controller")
          } else {
            self.response!(["apple pay is not set up correctly: [ no cards , merchantIdentifier]"])
            debugPrint("Failed to present payment controller")
              
          }
      })
    }
    
  class func applePayStatus() -> (Bool) {
      return (PKPaymentAuthorizationController.canMakePayments())
    
  }
  func getToken (token:PKPayment) -> PKPayment {
    return token
  }
  
 public static func generatePaymentTokenJSONString(payment: PKPayment) -> NSString {

    let token = payment.token
    let method = token.paymentMethod

    //  Apple Pay gives paymentData as JSON (binary)
    let paymentDataJSON: Any
    do {
        paymentDataJSON = try JSONSerialization.jsonObject(
            with: token.paymentData,
            options: []
        )
    } catch {
        return "{}"
    }

    let paymentToken: [String: Any] = [
        "paymentData": paymentDataJSON,   // EXACT Apple structure
        "paymentMethod": [
            "displayName": method.displayName ?? "",
            "network": method.network?.rawValue ?? "",
            "type": "debit"
        ],
        "transactionIdentifier": token.transactionIdentifier
    ]

    let finalJSON: [String: Any] = [
        "paymentToken": paymentToken
    ]

    do {
        let jsonData = try JSONSerialization.data(withJSONObject: paymentToken, options: [])
        let jsonString = String(data: jsonData, encoding: .utf8) ?? "{}"
        return jsonString as NSString
    } catch {
        return "{}"
    }
}

  
  @objc
    static func requiresMainQueueSetup() -> Bool {
    return false;
  }
  
}

extension Applepay: PKPaymentAuthorizationControllerDelegate {

    func paymentAuthorizationController(_ controller: PKPaymentAuthorizationController, didAuthorizePayment payment: PKPayment, handler completion: @escaping (PKPaymentAuthorizationResult) -> Void) {
      let token = Applepay.generatePaymentTokenJSONString(payment: payment)

      self.paymentStatus = .success
      self.response!([NSNull(),token])
      
      
      completion(PKPaymentAuthorizationResult(status: self.paymentStatus, errors: nil ))
        
    }
    
    func paymentAuthorizationControllerDidFinish(_ controller: PKPaymentAuthorizationController) {
        print("sheet closed")
        controller.dismiss(completion: nil)
    }
}
