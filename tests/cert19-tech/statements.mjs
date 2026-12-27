// cert19: hand-placed synthetic statements (fictional banks and people). Each has the true amounts:
// bank accounts: money in +, money out -; cards and credit lines: charges/advances -, payments/credits +.
import { page, money } from './lib.mjs';
const R = (t, x) => [t, x, 'r'];
export const S = [];

// 1. US checking, sectioned, positive amounts, no running balance, summary box with signed figures,
// daily ending balance grid and a Reg DD fee box with a year-to-date figure.
S.push({ name: 'S01-us-sectioned-checking', kind: 'bank', amounts: [2800, 410, -129.99, -182.56, -1000, -90, -84.12, -200, -34.28, -12], pages: [page([
  [['MERIDIAN NATIONAL BANK', 40, 'l', 12]],
  [['November 1, 2026 through November 30, 2026', 330]],
  [['Primary Account: 000000123456789', 330]], null,
  [['CHECKING SUMMARY', 40], ['Everyday Checking', 200]],
  [['Beginning Balance', 60], R('$2,450.18', 420)],
  [['Deposits and Additions', 60], R('3,210.00', 420)],
  [['Electronic Withdrawals', 60], R('-1,402.55', 420)],
  [['ATM & Debit Card Withdrawals', 60], R('-318.40', 420)],
  [['Fees', 60], R('-12.00', 420)],
  [['Ending Balance', 60], R('$3,927.23', 420)], null,
  [['DEPOSITS AND ADDITIONS', 40]],
  [['DATE', 40], ['DESCRIPTION', 100], R('AMOUNT', 550)],
  [['11/05', 40], ['Payroll ACME CORP PPD ID: 1234567890', 100], R('$2,800.00', 550)],
  [['11/14', 40], ['Zelle Payment From J Smith 9988776', 100], R('410.00', 550)],
  [['Total Deposits and Additions', 40], R('$3,210.00', 550)], null,
  [['ELECTRONIC WITHDRAWALS', 40]],
  [['DATE', 40], ['DESCRIPTION', 100], R('AMOUNT', 550)],
  [['11/03', 40], ['11/03 Online Payment 1122 To Comcast Cable', 100], R('$129.99', 550)],
  [['11/10', 40], ['Geico Auto Insurance PPD ID: 5544', 100], R('182.56', 550)],
  [['11/20', 40], ['Online Transfer To Sav ...4321 Transaction#: 1717', 100], R('1,000.00', 550)],
  [['11/28', 40], ['Verizon Wireless Payments PPD ID: 7788', 100], R('90.00', 550)],
  [['Total Electronic Withdrawals', 40], R('$1,402.55', 550)], null,
  [['ATM & DEBIT CARD WITHDRAWALS', 40]],
  [['DATE', 40], ['DESCRIPTION', 100], R('AMOUNT', 550)],
  [['11/04', 40], ["Card Purchase 11/03 Trader Joe's #123 Austin TX", 100], R('$84.12', 550)],
  [['11/12', 40], ['Non-Chase ATM Withdraw 11/12 Main St Austin TX', 100], R('200.00', 550)],
  [['11/22', 40], ['Card Purchase 11/21 Shell Oil 5744 Austin TX', 100], R('34.28', 550)],
  [['Total ATM & Debit Card Withdrawals', 40], R('$318.40', 550)], null,
  [['FEES', 40]],
  [['DATE', 40], ['DESCRIPTION', 100], R('AMOUNT', 550)],
  [['11/30', 40], ['Monthly Service Fee', 100], R('$12.00', 550)],
  [['Total Fees', 40], R('$12.00', 550)], null,
  [['Total for this period', 300], ['Total year-to-date', 430]],
  [['Total Overdraft Fees', 40], R('$0.00', 380), R('$35.00', 510)],
  [['Total Returned Item Fees', 40], R('$0.00', 380), R('$0.00', 510)], null,
  [['DAILY ENDING BALANCE', 40]],
  [['DATE', 40], R('AMOUNT', 160), ['DATE', 220], R('AMOUNT', 340)],
  [['11/03', 40], R('$2,320.19', 160), ['11/04', 220], R('2,236.07', 340)],
])] });

// 2. Credit union "Share Draft" checking, signed amount + running balance, an auto-loan ad in the footer.
S.push({ name: 'S02-cu-share-draft-loan-ad', kind: 'bank', amounts: [-56.12, 1650, -400, -325.50, -60], pages: [page([
  [['PINE RIVER FEDERAL CREDIT UNION', 40, 'l', 12]],
  [['Statement Period: 10/01/2026 - 10/31/2026', 330]],
  [['Member Number 0045123', 330]], null,
  [['SHARE DRAFT 0009', 40]],
  [['Date', 40], ['Transaction Description', 100], R('Amount', 470), R('Balance', 550)],
  [['10/01', 40], ['Beginning Balance', 100], R('1,204.33', 550)],
  [['10/02', 40], ['POS Debit KROGER #442 COLUMBUS OH', 100], R('-56.12', 470), R('1,148.21', 550)],
  [['10/05', 40], ['ACH Deposit EMPLOYER PAYROLL', 100], R('1,650.00', 470), R('2,798.21', 550)],
  [['10/09', 40], ['Share Draft #1042', 100], R('-400.00', 470), R('2,398.21', 550)],
  [['10/15', 40], ['ACH Debit ALLY AUTO PMT 8811', 100], R('-325.50', 470), R('2,072.71', 550)],
  [['10/28', 40], ['ATM Withdrawal 4410 BROAD ST', 100], R('-60.00', 470), R('2,012.71', 550)],
  [['10/31', 40], ['Ending Balance', 100], R('2,012.71', 550)], null,
  [['Need a new ride? Talk to us about an auto loan.', 40]],
  [['Federally insured by NCUA.', 40]],
])] });

// 3. UK current account: Money out / Money in, date once per day, balance at end of day.
S.push({ name: 'S03-uk-money-out-in-daily', kind: 'bank', amounts: [-42.18, -65, -750, 2140, -23.99, -50, 0.84], pages: [page([
  [['Harbourside Bank plc', 40, 'l', 12]],
  [['Statement period: 3 November 2025 to 2 December 2025', 300]],
  [['Sort code 20-00-00   Account 12345678', 300]], null,
  [['Your transactions', 40]],
  [['Date', 40], ['Description', 95], R('Money out £', 400), R('Money in £', 475), R('Balance £', 550)],
  [['3 Nov', 40], ['Start balance', 95], R('1,520.45', 550)],
  [['3 Nov', 40], ['Card payment to TESCO STORES 3021 On 1 Nov', 95], R('42.18', 400)],
  [['Direct debit to BRITISH GAS', 95], R('65.00', 400), R('1,413.27', 550)],
  [['7 Nov', 40], ['Bill payment to J SMITH ref RENT', 95], R('750.00', 400), R('663.27', 550)],
  [['14 Nov', 40], ['Received from ACME LTD SALARY', 95], R('2,140.00', 475)],
  [['Card payment to AMAZON.CO.UK', 95], R('23.99', 400), R('2,779.28', 550)],
  [['28 Nov', 40], ['Cash machine withdrawal', 95], R('50.00', 400), R('2,729.28', 550)],
  [['1 Dec', 40], ['Interest paid', 95], R('0.84', 475), R('2,730.12', 550)],
  [['2 Dec', 40], ['End balance', 95], R('2,730.12', 550)],
])] });

// 4. UK two pages, Paid out / Paid in, brought/carried forward, overdrawn balance marked D.
const hsbcHead = [['Date', 40], ['Payment type and details', 100], R('Paid out', 400), R('Paid in', 475), R('Balance', 550)];
S.push({ name: 'S04-uk-two-page-bfwd-D', kind: 'bank', amounts: [-38, -62, -650, 1900, -80, -4.60], pages: [page([
  [['Lantern Bank UK plc', 40, 'l', 12]],
  [['Statement period 01 October 2025 to 31 October 2025', 300]],
  [['Sortcode 40-11-22  Account Number 87654321', 300]], null,
  [['Your Bank Account details', 40]],
  hsbcHead,
  [['01 Oct 25', 40], ['BALANCE BROUGHT FORWARD', 100], R('412.40', 550)],
  [['02 Oct 25', 40], ['DD THAMES WATER', 100], R('38.00', 400)],
  [['VIS TESCO STORES 2201', 100], R('62.00', 400), R('312.40', 550)],
  [['BALANCE CARRIED FORWARD', 100], R('312.40', 550)],
  [['Page 1 of 2', 280]],
]), page([
  [['Your Bank Account details', 40]],
  hsbcHead,
  [['BALANCE BROUGHT FORWARD', 100], R('312.40', 550)],
  [['06 Oct 25', 40], ['SO LANDLORD RENT', 100], R('650.00', 400), R('337.60D', 550)],
  [['15 Oct 25', 40], ['CR ACME LTD SALARY', 100], R('1,900.00', 475), R('1,562.40', 550)],
  [['20 Oct 25', 40], ['ATM CASH NOTEMAC OCT20', 100], R('80.00', 400)],
  [['))) COSTA COFFEE', 100], R('4.60', 400), R('1,477.80', 550)],
  [['31 Oct 25', 40], ['BALANCE CARRIED FORWARD', 100], R('1,477.80', 550)],
  [['Page 2 of 2', 280]],
])] });

// 5. Canadian, date column right of the amounts (TD-style).
S.push({ name: 'S05-ca-date-right', kind: 'bank', amounts: [2100, -500, -245, -88.13, 150, -16.95], pages: [page([
  [['MAPLE TRUST BANK', 40, 'l', 12]],
  [['Statement Period: Oct 31, 2025 - Nov 30, 2025', 330]],
  [['Everyday Chequing Account 1234-5678901', 330]], null,
  [['DESCRIPTION', 40], R('CHEQUE/DEBIT', 330), R('DEPOSIT/CREDIT', 420), ['DATE', 440], R('BALANCE', 550)],
  [['BALANCE FORWARD', 40], ['OCT31', 440], R('1,820.55', 550)],
  [['PAYROLL DEP ACME', 40], R('2,100.00', 420), ['NOV03', 440], R('3,920.55', 550)],
  [['TFR-TO 6372343', 40], R('500.00', 330), ['NOV04', 440], R('3,420.55', 550)],
  [['CHQ#00123-4567', 40], R('245.00', 330), ['NOV07', 440], R('3,175.55', 550)],
  [['BELL CANADA BPY', 40], R('88.13', 330), ['NOV10', 440], R('3,087.42', 550)],
  [['E-TRANSFER CA***Q7W', 40], R('150.00', 420), ['NOV12', 440], R('3,237.42', 550)],
  [['MONTHLY ACCOUNT FEE', 40], R('16.95', 330), ['NOV30', 440], R('3,220.47', 550)],
])] });

// 6. Canadian, wrapped two-line descriptions, balance once a day, opening/closing rows.
S.push({ name: 'S06-ca-wrapped-daily', kind: 'bank', amounts: [-120, -64.37, 2450, -300, -4], pages: [page([
  [['NORTHERN ROYAL BANK', 40, 'l', 12]],
  [['From October 31, 2025 to November 30, 2025', 330]],
  [['Your account number: 01234-5678901', 330]], null,
  [['Details of your account activity', 40]],
  [['Date', 40], ['Description', 100], R('Withdrawals ($)', 400), R('Deposits ($)', 475), R('Balance ($)', 550)],
  [['01 Nov', 40], ['Opening Balance', 100], R('4,210.00', 550)],
  [['03 Nov', 40], ['Online Banking payment - 4421', 100], R('120.00', 400)],
  [['HYDRO ONE', 100]],
  [['Interac purchase - 1123', 100], R('64.37', 400), R('4,025.63', 550)],
  [['LOBLAWS #1022', 100]],
  [['10 Nov', 40], ['Payroll Deposit', 100], R('2,450.00', 475), R('6,475.63', 550)],
  [['ACME INC', 100]],
  [['17 Nov', 40], ['e-Transfer sent', 100], R('300.00', 400), R('6,175.63', 550)],
  [['J DOE', 100]],
  [['30 Nov', 40], ['Monthly fee', 100], R('4.00', 400), R('6,171.63', 550)],
  [['30 Nov', 40], ['Closing Balance', 100], R('6,171.63', 550)],
], 770, 12)] });

// 7. Australian, CR/DR balances, overdrawn mid-period, crosses New Year.
S.push({ name: 'S07-au-cr-dr-newyear', kind: 'bank', amounts: [3100, -142.65, -4500, -210.30, 1000],
  dates: ['2025-12-18', '2025-12-23', '2026-01-02', '2026-01-05', '2026-01-10'], pages: [page([
  [['Southern Cross Bank', 40, 'l', 12]],
  [['Statement Period 15 Dec 2025 - 14 Jan 2026', 330]],
  [['BSB 062-000   Account Number 1234 5678', 330]], null,
  [['Smart Access', 40]],
  [['Date', 40], ['Transaction', 90], R('Debit', 380), R('Credit', 450), R('Balance', 555)],
  [['15 Dec', 40], ['OPENING BALANCE', 90], R('$1,250.40 CR', 555)],
  [['18 Dec', 40], ['Direct Credit 123456 ACME PTY LTD SALARY', 90], R('3,100.00', 450), R('$4,350.40 CR', 555)],
  [['23 Dec', 40], ['Woolworths 1234 Sydney AU Card xx1234', 90], R('142.65', 380), R('$4,207.75 CR', 555)],
  [['Value Date: 21/12/2025', 90]],
  [['02 Jan', 40], ['Transfer To Savings NetBank', 90], R('4,500.00', 380), R('$292.25 DR', 555)],
  [['05 Jan', 40], ['Direct Debit 445566 AGL ENERGY', 90], R('210.30', 380), R('$502.55 DR', 555)],
  [['10 Jan', 40], ['Transfer From Savings NetBank', 90], R('1,000.00', 450), R('$497.45 CR', 555)],
  [['14 Jan', 40], ['CLOSING BALANCE', 90], R('$497.45 CR', 555)],
])] });

// 8. Indian, HDFC-style seven columns, lakh grouping, summary labels after the table.
S.push({ name: 'S08-in-seven-col-lakh', kind: 'bank', amounts: [-456, 85000, -10000, -12500, -25000], pages: [page([
  [['GANGA PRIVATE BANK LTD', 30, 'l', 12]],
  [['Statement From : 01/11/2026 To : 30/11/2026', 300, 'l', 8]],
  [['Account Type : SAVINGS ACCOUNT   IFSC : GPBL0000123', 300, 'l', 8]], null,
  [['Date', 30, 'l', 8], ['Narration', 75, 'l', 8], ['Chq./Ref.No.', 210, 'l', 8], ['Value Dt', 285, 'l', 8], ['Withdrawal Amt.', 400, 'r', 8], ['Deposit Amt.', 475, 'r', 8], ['Closing Balance', 560, 'r', 8]],
  [['02/11/26', 30, 'l', 8], ['UPI-SWIGGY-SWIGGY@ICICI-ICIC0', 75, 'l', 8], ['0000430612345678', 210, 'l', 8], ['02/11/26', 285, 'l', 8], R('456.00', 400), R('1,23,544.78', 560)],
  [['000001-430612345678-PAYMENT', 75, 'l', 8]],
  [['05/11/26', 30, 'l', 8], ['NEFT CR-GPBL0000001-ACME TECHN', 75, 'l', 8], ['NEFTINW-0123456789', 210, 'l', 8], ['05/11/26', 285, 'l', 8], R('85,000.00', 475), R('2,08,544.78', 560)],
  [['OLOGIES PVT LTD-SALARY NOV', 75, 'l', 8]],
  [['12/11/26', 30, 'l', 8], ['ATW-512345XXXXXX6789-S1ANMU01', 75, 'l', 8], ['000000123456', 210, 'l', 8], ['12/11/26', 285, 'l', 8], R('10,000.00', 400), R('1,98,544.78', 560)],
  [['20/11/26', 30, 'l', 8], ['ACH D- TP ACH ICICI PRU LIFE-1', 75, 'l', 8], ['0000000987654', 210, 'l', 8], ['20/11/26', 285, 'l', 8], R('12,500.00', 400), R('1,86,044.78', 560)],
  [['23456', 75, 'l', 8]],
  [['28/11/26', 30, 'l', 8], ['IMPS-631234567890-RAHUL SHARM', 75, 'l', 8], ['0000631234567890', 210, 'l', 8], ['28/11/26', 285, 'l', 8], R('25,000.00', 400), R('1,61,044.78', 560)],
  [['A-SBIN-XXXXXXX1234-RENT', 75, 'l', 8]], null,
  [['STATEMENT SUMMARY :-', 30, 'l', 8]],
  [['Opening Balance', 30, 'l', 8], ['Dr Count', 130, 'l', 8], ['Cr Count', 200, 'l', 8], ['Debits', 290, 'l', 8], ['Credits', 380, 'l', 8], ['Closing Bal', 480, 'l', 8]],
  [['1,24,000.78', 30, 'l', 8], ['4', 130, 'l', 8], ['1', 200, 'l', 8], ['47,956.00', 290, 'l', 8], ['85,000.00', 380, 'l', 8], ['1,61,044.78', 480, 'l', 8]],
], 770, 11)] });

// 9. US card, Chase-style summary with signed lines, payments printed with a minus.
S.push({ name: 'S09-us-card-signed', kind: 'card', amounts: [1245.67, 23.40, -6.45, -48.20, -15.49, -312.36, -173.00], pages: [page([
  [['RIVERSTONE BANK FREEDOM CARD', 40, 'l', 12]],
  [['ACCOUNT SUMMARY', 40]],
  [['Previous Balance', 40], R('$1,245.67', 250)],
  [['Payment, Credits', 40], R('-$1,269.07', 250)],
  [['Purchases', 40], R('+$555.50', 250)],
  [['Cash Advances', 40], R('$0.00', 250)],
  [['Balance Transfers', 40], R('$0.00', 250)],
  [['Fees Charged', 40], R('$0.00', 250)],
  [['Interest Charged', 40], R('$0.00', 250)],
  [['New Balance', 40], R('$532.10', 250)],
  [['Opening/Closing Date', 40], ['11/06/26 - 12/05/26', 160]],
  [['Credit Access Line', 40], R('$8,000', 250)],
  [['Available Credit', 40], R('$7,467', 250)],
  [['Payment Due Date: 01/02/27', 330]],
  [['Minimum Payment Due: $40.00', 330]], null,
  [['ACCOUNT ACTIVITY', 40]],
  [['Date of Transaction', 40], ['Merchant Name or Transaction Description', 140], R('$ Amount', 550)],
  [['PAYMENTS AND OTHER CREDITS', 40]],
  [['11/20', 40], ['Payment Thank You-Mobile', 140], R('-1,245.67', 550)],
  [['11/25', 40], ['AMAZON MKTPL*AB12C Amzn.com/bill WA', 140], R('-23.40', 550)],
  [['PURCHASE', 40]],
  [['11/07', 40], ['STARBUCKS STORE 12345 SEATTLE WA', 140], R('6.45', 550)],
  [['11/12', 40], ['SHELL OIL 57444 AUSTIN TX', 140], R('48.20', 550)],
  [['11/18', 40], ['NETFLIX.COM LOS GATOS CA', 140], R('15.49', 550)],
  [['11/29', 40], ['COSTCO WHSE #0123 AUSTIN TX', 140], R('312.36', 550)],
  [['12/02', 40], ['UBER *TRIP HELP.UBER.COM CA', 140], R('173.00', 550)],
  [['Totals Year-to-Date', 40]],
  [['Total fees charged in 2026', 40], R('$0.00', 550)],
  [['Total interest charged in 2026', 40], R('$0.00', 550)],
])] });

// 10. Card printing every amount positive, a return in the credits section.
S.push({ name: 'S10-card-all-positive-return', kind: 'card', amounts: [980, 42, -132.10, -412, -11.99, -84.16], pages: [page([
  [['BLUE HARBOR CARD SERVICES', 40, 'l', 12]],
  [['Closing Date 11/28/26', 330]],
  [['Previous Balance', 40], R('$980.00', 250)],
  [['Payments/Credits', 40], R('$1,022.00', 250)],
  [['New Charges', 40], R('$640.25', 250)],
  [['Fees', 40], R('$0.00', 250)],
  [['Interest Charged', 40], R('$0.00', 250)],
  [['New Balance', 40], R('$598.25', 250)],
  [['Minimum Payment Due', 40], R('$35.00', 250)], null,
  [['Payments and Credits', 40]],
  [['Date', 40], ['Description', 110], R('Amount', 550)],
  [['11/05/26', 40], ['AUTOPAY PAYMENT RECEIVED - THANK YOU', 110], R('$980.00', 550)],
  [['11/19/26', 40], ['RETURN - TARGET 0123 AUSTIN TX', 110], R('$42.00', 550)],
  [['New Charges', 40]],
  [['Date', 40], ['Description', 110], R('Amount', 550)],
  [['11/02/26', 40], ['WHOLE FOODS MARKET AUSTIN TX', 110], R('$132.10', 550)],
  [['11/09/26', 40], ['DELTA AIR LINES ATLANTA', 110], R('$412.00', 550)],
  [['11/15/26', 40], ['SPOTIFY USA', 110], R('$11.99', 550)],
  [['11/21/26', 40], ['HOME DEPOT #6543', 110], R('$84.16', 550)],
])] });

// 11. UK card, payment marked CR, everything else unmarked.
S.push({ name: 'S11-uk-card-cr', kind: 'card', amounts: [-54.20, -88.40, 400, -35.16, -49.99],
  dates: ['2025-10-28', '2025-11-02', '2025-11-05', '2025-11-14', '2025-11-21'], pages: [page([
  [['Kestrel Card', 40, 'l', 12]],
  [['Statement date 25 November 2025', 330]],
  [['Previous balance', 40], R('£812.40', 250)],
  [['Payments and credits', 40], R('£400.00', 250)],
  [['New spending', 40], R('£227.75', 250)],
  [['Interest', 40], R('£0.00', 250)],
  [['New balance', 40], R('£640.15', 250)],
  [['Minimum payment', 40], R('£25.00', 250)],
  [['Pay by 18 December 2025', 330]],
  [['Credit limit', 40], R('£3,000.00', 250)], null,
  [['Your transactions', 40]],
  [['Date', 40], ['Description', 100], R('Amount', 550)],
  [['28 Oct', 40], ['TESCO STORES 2201 LONDON', 100], R('54.20', 550)],
  [['02 Nov', 40], ['TRAINLINE.COM', 100], R('88.40', 550)],
  [['05 Nov', 40], ['Payment received - thank you', 100], R('400.00 CR', 550)],
  [['14 Nov', 40], ['AMAZON.CO.UK*AB12', 100], R('35.16', 550)],
  [['21 Nov', 40], ['PRET A MANGER', 100], R('49.99', 550)],
])] });

// 12. Indian card: header "Amount (in Rs.)", payment marked Cr, summary labels with figures beneath.
S.push({ name: 'S12-in-card-in-rs', kind: 'card', amounts: [-456, -2999, 12450, -4850.40, -460], pages: [page([
  [['GANGA BANK CREDIT CARD STATEMENT', 40, 'l', 12]],
  [['Statement Date 15/11/2026', 330]],
  [['Payment Due Date 05/12/2026', 330]],
  [['Credit Limit', 40], ['Available Credit Limit', 200]],
  [['2,00,000', 40], ['1,91,234', 200]], null,
  [['Opening Balance', 40], ['Payment/Credits', 140], ['Purchase/Debits', 240], ['Finance Charges', 340], ['Total Dues', 440]],
  [['12,450.00', 40], ['12,450.00', 140], ['8,765.40', 240], ['0.00', 340], ['8,765.40', 440]],
  [['Minimum Amount Due', 40], R('440.00', 250)], null,
  [['Domestic Transactions', 40]],
  [['Date', 40], ['Transaction Description', 120], R('Amount (in Rs.)', 550)],
  [['18/10/2026', 40], ['SWIGGY BANGALORE', 120], R('456.00', 550)],
  [['22/10/2026', 40], ['AMAZON PAY INDIA', 120], R('2,999.00', 550)],
  [['28/10/2026', 40], ['PAYMENT RECEIVED - THANK YOU NETBANKING', 120], R('12,450.00 Cr', 550)],
  [['03/11/2026', 40], ['INDIGO AIRLINES', 120], R('4,850.40', 550)],
  [['10/11/2026', 40], ['BIGBASKET', 120], R('460.00', 550)],
])] });

// 13. HELOC, one signed amount column + balance; a wrapped row line says "TO CHECKING".
S.push({ name: 'S13-heloc-to-checking', kind: 'loan', amounts: [-3000, 650, -62.45], pages: [page([
  [['SUMMIT HOME EQUITY LINE OF CREDIT', 40, 'l', 12]],
  [['Statement Period 10/16/2026 to 11/15/2026', 330]],
  [['Credit Limit', 40], R('$50,000.00', 250)],
  [['Previous Balance', 40], R('$12,300.00', 250)],
  [['New Balance', 40], R('$14,712.45', 250)],
  [['Minimum Payment Due', 40], R('$145.20', 250)], null,
  [['Date', 40], ['Description', 100], R('Amount', 470), R('Balance', 550)],
  [['10/20', 40], ['ONLINE ADVANCE', 100], R('3,000.00', 470), R('15,300.00', 550)],
  [['TO CHECKING XXXX1234', 100]],
  [['10/28', 40], ['PAYMENT - THANK YOU', 100], R('-650.00', 470), R('14,650.00', 550)],
  [['11/15', 40], ['INTEREST CHARGE', 100], R('62.45', 470), R('14,712.45', 550)],
])] });

// 14. Personal line of credit: Advances / Payments / Balance columns.
S.push({ name: 'S14-loc-advances-payments', kind: 'loan', amounts: [-1500, 300, -21.40], pages: [page([
  [['CEDAR PERSONAL LINE OF CREDIT', 40, 'l', 12]],
  [['Statement period November 1, 2026 - November 30, 2026', 300]],
  [['Previous balance', 40], R('2,000.00', 250)], null,
  [['Date', 40], ['Description', 100], R('Advances', 400), R('Payments', 475), R('Balance', 550)],
  [['11/03', 40], ['Advance', 100], R('1,500.00', 400), R('3,500.00', 550)],
  [['11/15', 40], ['Payment received', 100], R('300.00', 475), R('3,200.00', 550)],
  [['11/30', 40], ['Interest', 100], R('21.40', 400), R('3,221.40', 550)],
])] });

// 15. Online printout, newest first, pending section on top.
const s15h = [['Date', 40], ['Description', 110], R('Amount', 470), R('Balance', 550)];
S.push({ name: 'S15-newest-first-pending', kind: 'bank', amounts: [120, -64.30, 1500, -1400, -5.25], pages: [page([
  [['OAKLEAF BANK', 40, 'l', 12]],
  [['Everyday Checking ...4455', 40]],
  [['Statement period 11/01/2025 - 11/30/2025', 330]],
  [['Beginning balance on 11/1/2025', 40], R('$1,730.00', 300)],
  [['Ending balance on 11/30/2025', 40], R('$1,880.45', 300)], null,
  [['Pending transactions', 40]],
  s15h,
  [['12/01/2025', 40], ['AMAZON.COM*RT4', 110], R('-23.11', 470)], null,
  [['Posted transactions', 40]],
  s15h,
  [['11/30/2025', 40], ['ZELLE FROM M JONES', 110], R('120.00', 470), R('1,880.45', 550)],
  [['11/26/2025', 40], ['TARGET T-1234', 110], R('-64.30', 470), R('1,760.45', 550)],
  [['11/20/2025', 40], ['PAYROLL ACME DIR DEP', 110], R('1,500.00', 470), R('1,824.75', 550)],
  [['11/14/2025', 40], ['RENT PAYMENT WEB PMT', 110], R('-1,400.00', 470), R('324.75', 550)],
  [['11/02/2025', 40], ['STARBUCKS', 110], R('-5.25', 470), R('1,724.75', 550)],
])] });

// 16. US: horizontal summary, checks section, fee box after the tables.
S.push({ name: 'S16-us-checks-horizontal-summary', kind: 'bank', amounts: [450, 800, -88.75, -400, -624, -500], pages: [page([
  [['LONE STAR COMMUNITY BANK', 40, 'l', 12]],
  [['Statement Period: November 1, 2025 - November 30, 2025', 300]],
  [['Simple Checking', 40]],
  [['Beginning balance', 40], ['Deposits/Credits', 160], ['Withdrawals/Debits', 280], ['Ending balance', 420]],
  [['$3,100.00', 40], ['$1,250.00', 160], ['$1,612.75', 280], ['$2,737.25', 420]], null,
  [['Deposits and other credits', 40]],
  [['Date', 40], ['Description', 100], R('Amount', 550)],
  [['11/07', 40], ['MOBILE DEPOSIT REF 4412', 100], R('450.00', 550)],
  [['11/21', 40], ['ACME PAYROLL DIRECT DEP', 100], R('800.00', 550)],
  [['Total deposits and other credits', 40], R('$1,250.00', 550)], null,
  [['Withdrawals and other debits', 40]],
  [['Date', 40], ['Description', 100], R('Amount', 550)],
  [['11/03', 40], ['CHECKCARD 1102 HEB #432', 100], R('88.75', 550)],
  [['11/18', 40], ['ONLINE TRANSFER TO SAVINGS', 100], R('400.00', 550)],
  [['Total withdrawals and other debits', 40], R('$488.75', 550)], null,
  [['Checks', 40]],
  [['Check number', 40], ['Date paid', 150], R('Amount', 550)],
  [['1201', 40], ['11/09', 150], R('624.00', 550)],
  [['1202*', 40], ['11/16', 150], R('500.00', 550)],
  [['Total checks', 40], R('$1,124.00', 550)],
  [['* indicates a break in check number sequence', 40]], null,
  [['Total for this period', 300], ['Total year-to-date', 430]],
  [['Total Overdraft Fees', 40], R('$0.00', 380), R('$35.00', 510)],
  [['Total Returned Item Fees', 40], R('$0.00', 380), R('$0.00', 510)],
])] });

// 17. UK savings: Money in before Money out, no balances, Total in / Total out.
S.push({ name: 'S17-uk-savings-total-in-out', kind: 'bank', amounts: [500, -300, 720, 6.75], pages: [page([
  [['Fenland Building Society', 40, 'l', 12]],
  [['Easy Access Savings Account', 40]],
  [['Statement period 1 October 2025 to 31 October 2025', 300]],
  [['Total in £1,226.75', 40], ['Total out £300.00', 200]], null,
  [['Date', 40], ['Details', 120], R('Money in', 470), R('Money out', 550)],
  [['03 Oct 2025', 40], ['Transfer from current account', 120], R('500.00', 470)],
  [['10 Oct 2025', 40], ['Transfer to current account', 120], R('300.00', 550)],
  [['15 Oct 2025', 40], ['Standing order J SMITH', 120], R('720.00', 470)],
  [['31 Oct 2025', 40], ['Interest', 120], R('6.75', 470)],
])] });

// 18. Canadian card: transaction + posting dates, AMOUNT($), payment with -$.
S.push({ name: 'S18-ca-card-two-dates', kind: 'card', amounts: [-4.35, 520.20, -152.80, -64.90, -120], pages: [page([
  [['AURORA VISA CARD', 40, 'l', 12]],
  [['STATEMENT PERIOD: October 22, 2025 to November 21, 2025', 300]],
  [['PREVIOUS STATEMENT BALANCE', 40], R('$1,020.33', 300)],
  [['NEW BALANCE', 40], R('$842.18', 300)],
  [['Minimum Payment', 40], R('$10.00', 300)],
  [['Credit Limit', 40], R('$5,000.00', 300)], null,
  [['TRANSACTION DATE', 40], ['POSTING DATE', 130], ['ACTIVITY DESCRIPTION', 210], R('AMOUNT($)', 550)],
  [['NOV 3', 40], ['NOV 4', 130], ['TIM HORTONS #1234 TORONTO ON', 210], R('$4.35', 550)],
  [['NOV 8', 40], ['NOV 8', 130], ['PAYMENT - THANK YOU', 210], R('-$520.20', 550)],
  [['NOV 10', 40], ['NOV 12', 130], ['CANADIAN TIRE #145 TORONTO ON', 210], R('$152.80', 550)],
  [['NOV 15', 40], ['NOV 17', 130], ['ESSO 5512 MISSISSAUGA ON', 210], R('$64.90', 550)],
  [['NOV 20', 40], ['NOV 21', 130], ['AIR CANADA 0142 WINNIPEG MB', 210], R('$120.00', 550)],
])] });

// 19. Auto loan with a principal/interest breakdown (more number columns than roles).
S.push({ name: 'S19-auto-loan-breakdown', kind: 'loan', amounts: [425], pages: [page([
  [['DRIVEWELL AUTO LOAN STATEMENT', 40, 'l', 12]],
  [['Statement Date 11/15/2026', 330]],
  [['Principal Balance', 40], R('$14,575.00', 250)], null,
  [['Date', 40], ['Description', 100], R('Amount', 330), R('Principal', 400), R('Interest', 470), R('Balance', 550)],
  [['10/15', 40], ['Payment Received', 100], R('425.00', 330), R('363.80', 400), R('61.20', 470), R('14,575.00', 550)],
])] });

// 20. US deposits section with a negative correction: explicit sign turns off section signs.
S.push({ name: 'S20-us-section-correction', kind: 'bank', amounts: [450, -50, -120, -30], pages: [page([
  [['PRAIRIE STATE BANK', 40, 'l', 12]],
  [['Statement Period: November 1, 2025 - November 30, 2025', 300]],
  [['Personal Checking', 40]],
  [['Beginning Balance', 40], R('$1,000.00', 300)],
  [['Ending Balance', 40], R('$1,250.00', 300)], null,
  [['Deposits', 40]],
  [['Date', 40], ['Description', 100], R('Amount', 550)],
  [['11/04', 40], ['DEPOSIT', 100], R('450.00', 550)],
  [['11/06', 40], ['DEPOSIT CORRECTION', 100], R('-50.00', 550)],
  [['Withdrawals', 40]],
  [['Date', 40], ['Description', 100], R('Amount', 550)],
  [['11/10', 40], ['POS PURCHASE WALMART', 100], R('120.00', 550)],
  [['11/20', 40], ['ATM WITHDRAWAL', 100], R('30.00', 550)],
])] });

// 21. UK current account with "Incoming payments" / "Outgoing payments" sections, no running balance.
S.push({ name: 'S21-uk-incoming-outgoing', kind: 'bank', amounts: [1850, 25, -720, -64.10], pages: [page([
  [['Tidewater Bank plc', 40, 'l', 12]],
  [['Current Account   Sort code 30-11-22', 40]],
  [['Statement period 1 October 2025 to 31 October 2025', 300]],
  [['Opening balance', 40], R('£402.10', 300)],
  [['Closing balance', 40], R('£1,493.00', 300)], null,
  [['Incoming payments', 40]],
  [['Date', 40], ['Details', 110], R('Amount', 550)],
  [['01 Oct', 40], ['ACME LTD SALARY', 110], R('1,850.00', 550)],
  [['18 Oct', 40], ['J SMITH DINNER', 110], R('25.00', 550)],
  [['Outgoing payments', 40]],
  [['Date', 40], ['Details', 110], R('Amount', 550)],
  [['02 Oct', 40], ['RENT LANDLORD LTD', 110], R('720.00', 550)],
  [['20 Oct', 40], ['OCTOPUS ENERGY', 110], R('64.10', 550)],
])] });

// 22. US card where payments are in their own "Payments" table and charges have no section words.
S.push({ name: 'S22-us-card-payments-table-first', kind: 'card', amounts: [600, -88.12, -45.00, -310.55], pages: [page([
  [['CANYON CREDIT CARD', 40, 'l', 12]],
  [['Statement Closing Date 11/24/2026', 330]],
  [['Previous Balance', 40], R('$700.00', 250)],
  [['New Balance', 40], R('$543.67', 250)],
  [['Minimum Payment Due', 40], R('$25.00', 250)],
  [['Credit Limit', 40], R('$4,000.00', 250)], null,
  [['Payments', 40]],
  [['Trans Date', 40], ['Post Date', 100], ['Description', 160], R('Amount', 550)],
  [['11/02', 40], ['11/02', 100], ['ONLINE PAYMENT', 160], R('600.00', 550)],
  [['Transactions', 40]],
  [['Trans Date', 40], ['Post Date', 100], ['Description', 160], R('Amount', 550)],
  [['11/05', 40], ['11/06', 100], ['KROGER #0512', 160], R('88.12', 550)],
  [['11/11', 40], ['11/12', 100], ['CHEVRON 0091', 160], R('45.00', 550)],
  [['11/19', 40], ['11/20', 100], ['BEST BUY 00412', 160], R('310.55', 550)],
])] });

// 23. US checking printout: "Debit"/"Credit" words in a Type column, amounts all positive, running balance.
S.push({ name: 'S23-us-type-column', kind: 'bank', amounts: [-42.10, 1200, -15.99, -300], pages: [page([
  [['BAYSIDE SAVINGS BANK', 40, 'l', 12]],
  [['Statement period 11/01/2025 - 11/30/2025', 330]],
  [['Checking Account ...7788', 40]],
  [['Date', 40], ['Description', 100], ['Type', 360], R('Amount', 470), R('Balance', 550)],
  [['11/01/2025', 40], ['Opening Balance', 100], R('500.00', 550)],
  [['11/03/2025', 40], ['WALGREENS #1234', 100], ['Debit', 360], R('42.10', 470), R('457.90', 550)],
  [['11/07/2025', 40], ['DIRECT DEP ACME', 100], ['Credit', 360], R('1,200.00', 470), R('1,657.90', 550)],
  [['11/12/2025', 40], ['HULU 877-8244858', 100], ['Debit', 360], R('15.99', 470), R('1,641.91', 550)],
  [['11/25/2025', 40], ['ZELLE TO K LEE', 100], ['Debit', 360], R('300.00', 470), R('1,341.91', 550)],
])] });

// 24. AU credit card with a running balance, payments with "-", owed balance positive.
S.push({ name: 'S24-au-card-running-balance', kind: 'card', amounts: [-89.50, -230, 500, -12.40], pages: [page([
  [['Wattle Bank Low Rate Mastercard', 40, 'l', 12]],
  [['Statement period 1 Nov 2025 - 30 Nov 2025', 330]],
  [['Credit limit', 40], R('$6,000.00', 250)],
  [['Minimum payment', 40], R('$25.00', 250)],
  [['Opening balance', 40], R('$812.00', 250)],
  [['Closing balance', 40], R('$643.90', 250)], null,
  [['Date', 40], ['Transaction details', 100], R('Amount', 470), R('Balance', 550)],
  [['03 Nov', 40], ['COLES 0456 MELBOURNE', 100], R('89.50', 470), R('901.50', 550)],
  [['09 Nov', 40], ['QANTAS AIRWAYS', 100], R('230.00', 470), R('1,131.50', 550)],
  [['15 Nov', 40], ['PAYMENT RECEIVED, THANK YOU', 100], R('-500.00', 470), R('631.50', 550)],
  [['28 Nov', 40], ['NETFLIX.COM', 100], R('12.40', 470), R('643.90', 550)],
])] });

// 25. Control for 13: the same HELOC without the wrapped "TO CHECKING" line.
S.push({ name: 'S25-heloc-control', kind: 'loan', amounts: [-3000, 650, -62.45], pages: [page([
  [['SUMMIT HOME EQUITY LINE OF CREDIT', 40, 'l', 12]],
  [['Statement Period 10/16/2026 to 11/15/2026', 330]],
  [['Credit Limit', 40], R('$50,000.00', 250)],
  [['Previous Balance', 40], R('$12,300.00', 250)],
  [['New Balance', 40], R('$14,712.45', 250)],
  [['Minimum Payment Due', 40], R('$145.20', 250)], null,
  [['Date', 40], ['Description', 100], R('Amount', 470), R('Balance', 550)],
  [['10/20', 40], ['ONLINE ADVANCE', 100], R('3,000.00', 470), R('15,300.00', 550)],
  [['10/28', 40], ['PAYMENT - THANK YOU', 100], R('-650.00', 470), R('14,650.00', 550)],
  [['11/15', 40], ['INTEREST CHARGE', 100], R('62.45', 470), R('14,712.45', 550)],
])] });

// 26. Credit union auto loan: payment printed positive, balance falls; an info line mentions savings.
S.push({ name: 'S26-cu-auto-loan-savings-line', kind: 'loan', amounts: [425, 425], pages: [page([
  [['PINE RIVER FEDERAL CREDIT UNION', 40, 'l', 12]],
  [['Statement Period: 10/01/2026 - 11/30/2026', 330]],
  [['AUTO LOAN 0140', 40]],
  [['Previous Balance', 40], R('$15,000.00', 250)],
  [['New Balance', 40], R('$14,150.00', 250)], null,
  [['Date', 40], ['Description', 100], R('Amount', 470), R('Balance', 550)],
  [['10/15', 40], ['Payment Received', 100], R('425.00', 470), R('14,575.00', 550)],
  [['11/15', 40], ['Payment Received', 100], R('425.00', 470), R('14,150.00', 550)], null,
  [['Dividends earned on your savings this year: $12.40', 40]],
])] });

// 27. Card with two cardholders, sub-headings and per-cardholder totals, payments negative.
S.push({ name: 'S27-card-two-cardholders', kind: 'card', amounts: [400, -25.10, -60.00, -14.99, -102.37], pages: [page([
  [['LAKESHORE REWARDS CARD', 40, 'l', 12]],
  [['Statement Closing Date 11/24/2026', 330]],
  [['Previous Balance', 40], R('$520.00', 250)],
  [['New Balance', 40], R('$322.46', 250)],
  [['Minimum Payment Due', 40], R('$25.00', 250)],
  [['Credit Limit', 40], R('$9,000.00', 250)], null,
  [['Trans Date', 40], ['Description', 110], R('Amount', 550)],
  [['11/01', 40], ['AUTOPAY PAYMENT', 110], R('-400.00', 550)],
  [['JOHN Q SAMPLE  CARD ENDING 1234', 40]],
  [['11/04', 40], ['PANERA BREAD #204', 110], R('25.10', 550)],
  [['11/09', 40], ['EXXONMOBIL 4412', 110], R('60.00', 550)],
  [['Total for JOHN Q SAMPLE', 40], R('$85.10', 550)],
  [['JANE R SAMPLE  CARD ENDING 5678', 40]],
  [['11/12', 40], ['APPLE.COM/BILL', 110], R('14.99', 550)],
  [['11/20', 40], ['TARGET 00012345', 110], R('102.37', 550)],
  [['Total for JANE R SAMPLE', 40], R('$117.36', 550)],
])] });
