#include <SPI.h>
#include <MFRC522.h>
#include <ESP32Servo.h>
#include <FirebaseClient.h>
#include <WiFiClientSecure.h>
#include "Wire.h"
#include "I2CKeyPad.h"
#include <LiquidCrystal_I2C.h>
#include "DHT.h"
#include <WebServer.h>
#include <Update.h>
#define RELAY_IN1 26
#define RELAY_IN2 25
#define RST_PIN 16
#define SS_PIN 21
#define LIGHT_PIN_A 34 ///cảm biến as analog
#define DHTPIN 18      
#define DHTTYPE DHT11 
#define buzzer 5
#define LIGHT_A_WARNING 13 ////cảm biến as lazer
#define LED_AN_NINH 14
#define LAZER 12
#define BUTTON_PIN 27
bool auto_control ;
//////////////face_id////////////////////////
bool true_face = false;
//////////ligh///////////////
int last_lightValue ;
int counter_button = 0;
bool security;
////////////////define DHT11/////////////
DHT dht(DHTPIN, DHTTYPE);
float humidity ;    // Đọc độ ẩm
float temperature ; // Đọc nhiệt độ (°C)
float last_humidity ;    
float last_temperature ; 
////////////////define lcd/////////
LiquidCrystal_I2C lcd(0x27, 16, 2); // LCD 16x2 tại địa chỉ 0x27
//////////Define keypad//////////////////////
const uint8_t KEYPAD_ADDRESS = 0x20; // Keypad tại địa chỉ 0x24
I2CKeyPad keyPad(KEYPAD_ADDRESS, &Wire);
char lastKey = 'N'; // Trạng thái phím trước đó (N = NoKey)
#define MAX_INPUT_LENGTH 5 // Số ký tự tối đa (không tính '#')

///////////////Define RFID/////////////////
MFRC522 mfrc522(SS_PIN, RST_PIN);
Servo myServo;
Servo myServo_cong;
const byte correctUID[4] = {0xB3, 0x58, 0x77, 0x28}; // Thay thế với UID thẻ
const int servoPin = 15 ;  // Chân điều khiển servo
const int servoPin_cong = 2 ;
//////////////////////define firebase
const char* ssid = "hyhy";
const char* password = "00000000";

#define DATABASE_SECRET "WIHnEWZEyibhHdnSIX9oOK1uZu7xRZn0mL4ghMhW"
#define DATABASE_URL "https://smarthome-da2-default-rtdb.firebaseio.com/"
WiFiClientSecure ssl;
DefaultNetwork network;
AsyncClientClass client(ssl, getNetwork(network));
FirebaseApp app;
RealtimeDatabase Database;
AsyncResult result;
LegacyToken dbSecret(DATABASE_SECRET);
void printError(int code, const String &msg)
{
    Firebase.printf("Error, msg: %s, code: %d\n", msg.c_str(), code);
}

void setup() {
  Serial.begin(115200);
  pinMode(buzzer, OUTPUT);
  pinMode(LAZER, OUTPUT);
  pinMode(LED_AN_NINH, OUTPUT);
  pinMode(RELAY_IN1, OUTPUT);
  pinMode(RELAY_IN2, OUTPUT);
  pinMode(LIGHT_A_WARNING, INPUT);
  pinMode(BUTTON_PIN, INPUT);
  dht.begin();
  SPI.begin(17, 19, 23);  // SCK, MISO, MOSI
  mfrc522.PCD_Init();  // Khởi tạo module RC522
  Serial.println("Quet the RFID de doc du lieu...");
    // Khởi tạo bus I2C mặc định (SDA, SCL)
  Wire.begin();
  // Wire.setClock(400000);
  lcd.init();         // Khởi tạo màn hình LCD
  lcd.backlight();    // Bật đèn nền
  // Khởi tạo keypad
    while (!keyPad.begin()) {
    Serial.println("ERROR: Cannot communicate with keypad.");
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("FAIL KEYPAD!");
  } 
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("DONE KEYPAD!");
    Serial.println("KEYPAD READY!");
    SPI.begin(17, 19, 23); // SCK, MISO, MOSI
    delay(1500);
    
  wifi_firebase_setup(); // kết nối wifi - khởi tạo firebase
  // begin_webserver_upload();
  myServo.attach(servoPin);  // Gắn servo vào chân đã định
  myServo.write(0);  // Đặt servo ở vị trí đóng cửa (0 độ)
  myServo_cong.attach(servoPin_cong);  // Gắn servo vào chân đã định
  myServo_cong.write(0);  // Đặt servo ở vị trí đóng cửa (0 độ)
  
}

void loop() {
  auto_control = Database.get<bool>(client, "/PJ2/auto");
  check_light();
  check_keypad_with_timer();
  check_DHT11();
  check_keypad_with_timer();
  lcd.setCursor(0, 1);
  lcd.print("ENTER PASSWORD  ");
  check_RFID();
  check_keypad_with_timer();
  an_ninh();
  check_keypad_with_timer();
  bool mocong = Database.get<bool>(client, "/PJ2/gate");
  check_keypad_with_timer();
  if (mocong){
    mo_cong();
  }
  check_keypad_with_timer();
  bool mocua = Database.get<bool>(client, "/PJ2/door");
  check_keypad_with_timer();
  if (mocua){
    mo_cua();
  }
  check_keypad_with_timer();
}
bool isCorrectCard() {  // Hàm này kiểm tra xem thẻ RFID hiện tại có UID (mã định danh) khớp với UID hợp lệ được lưu trữ hay không.
  for (byte i = 0; i < mfrc522.uid.size; i++) {    // Vòng lặp duyệt qua từng byte của UID đọc từ thẻ RFID.
    if (mfrc522.uid.uidByte[i] != correctUID[i]) {  // So sánh từng byte của UID đọc được (mfrc522.uid.uidByte[i]) với UID hợp lệ (correctUID[i]).
      return false; // Nếu có bất kỳ byte nào không khớp, trả về false ngay lập tức, nghĩa là thẻ không hợp lệ.
    }
  }
  return true; // Nếu tất cả các byte đều khớp, trả về true, nghĩa là thẻ hợp lệ.
}
void wifi_firebase_setup(){
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("CONNECTING WIFI");
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi ..");
  while (WiFi.status() != WL_CONNECTED) {
    Serial.print('.');
    lcd.setCursor(0, 1);
    lcd.print("...");
    delay(500);
    lcd.setCursor(0, 1);
    lcd.print("   ");
    delay(500);
  }
  Serial.println(WiFi.localIP());
  Serial.println();
  Firebase.printf("Firebase Client v%s\n", FIREBASE_CLIENT_VERSION);
  ssl.setInsecure();
  initializeApp(client, app, getAuth(dbSecret));
  app.getApp<RealtimeDatabase>(Database);
  Database.url(DATABASE_URL);
  client.setAsyncResult(result);
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("WIFI DONE");
  lcd.setCursor(0, 1);
  lcd.print("FIREBASE DONE");
  delay(1500);
}
void check_RFID(){
  mfrc522.PCD_Init(); //Khởi tạo module RFID RC522, cấu hình giao tiếp giữa vi điều khiển và module.
  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) { // Thực hiện một hành động nếu không có thẻ mới hoặc không đọc được UID của thẻ.
    Wire.begin(); //Khởi tạo giao tiếp I2C để sử dụng màn hình LCD
    lcd.setCursor(0, 0);lcd.print("NHIET DO : ");
    lcd.setCursor(12, 0);lcd.print(temperature);
    return;
  }
  Serial.print("Card UID:");
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    Serial.print(mfrc522.uid.uidByte[i] < 0x10 ? " 0" : " ");
    Serial.print(mfrc522.uid.uidByte[i], HEX);
  }
  Serial.println();

  // Kiểm tra nếu UID khớp với mã thẻ đã lưu
  if (isCorrectCard()) {
    mo_cong();
  } else {
    Serial.println("The sai!");
    Wire.begin();
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("THE SAI");
    delay(2000);
  }

  // Tạm dừng kết nối với thẻ
  mfrc522.PICC_HaltA(); //dùng để dừng giao tiếp (halt) với một thẻ RFID để đầu đọc có thể xử lý thẻ khác hoặc tiết kiệm năng lượng.
}


char getKeyPressed() {
  static const char keyMap[] = "123A456B789C*0#DNF"; // N = NoKey, F = Fail
  uint8_t keyIndex = keyPad.getKey();

  if (keyIndex < sizeof(keyMap)) {
    return keyMap[keyIndex];
  } else {
    return 'N'; // Trả về NoKey nếu không có phím nào được nhấn
  }
}
bool getKeyPressed1() {
  static const char keyMap[] = "123A456B789C*0#DNF"; // N = NoKey, F = Fail
  uint8_t keyIndex = keyPad.getKey();

  if (keyIndex < sizeof(keyMap)) {
    return true;
  } else {
    return false; // Trả về NoKey nếu không có phím nào được nhấn
  }
}
void check_keypad(){
  Wire.begin();
  char currentKey = getKeyPressed();
  // Xử lý khi nhấn phím mới
  if (currentKey != 'N' && currentKey != lastKey) {
    Serial.print("Key Pressed: ");
    Serial.println(currentKey);
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Key: ");
    lcd.print(currentKey);
    lastKey = currentKey; // Cập nhật trạng thái phím trước đó
  }
  // Xóa trạng thái khi thả phím
  if (currentKey == 'N') {
    lastKey = 'N';
  }
  delay(50); // Tránh debounce
}
void check_keypad_with_timer() {
  Wire.begin();
  static char inputBuffer[MAX_INPUT_LENGTH + 1] = ""; // Bộ đệm lưu ký tự nhập
  static char currentKey = 'N';                      // Phím hiện tại
  static bool isInputting = false;                   // Trạng thái đang nhập
  char keyPressed = getKeyPressed();
  Serial.println(keyPressed);
  // if (keyPressed != 'N' && keyPressed != currentKey) isInputting = !isInputting;
  if (keyPressed == 'D'){
      detec_face();
      lcd.clear();
  } else if (keyPressed != 'N' && keyPressed != currentKey) {
    isInputting = !isInputting;  // tắt nhập 2 ký tự liên tục
    lcd.clear();
  }
  // } else if (keyPressed != 'N') isInputting = !isInputting; // bật nhập 2 ký tự liên tục
    while (isInputting) {
    
    unsigned long startTime = millis(); // Bắt đầu đếm giờ
    int remainingTime = 20;

    while (remainingTime > 0) {
      unsigned long elapsedTime = (millis() - startTime) / 1000;
      remainingTime = 20 - elapsedTime;

      if (remainingTime <= 0) { // Nếu hết thời gian
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("Time Out!");
        delay(2000); // Hiển thị 2s rồi xóa
        isInputting = false;
        memset(inputBuffer, 0, sizeof(inputBuffer)); // Xóa bộ đệm
        return;
      }
      lcd.setCursor(0, 0);
      lcd.print("Input: ");
      lcd.print(inputBuffer);
      lcd.setCursor(0, 1);
      lcd.print("Time: ");
      lcd.print(remainingTime);
      lcd.print("s");

      // Kiểm tra phím bấm
      char keyPressed = getKeyPressed();
        Serial.println(keyPressed);
      if (keyPressed != 'N' ) {//&& keyPressed != currentKey
        currentKey = keyPressed;
        Serial.print("Phim an : ");
        Serial.println(currentKey);
        // Xử lý phím nhập
        if (currentKey >= '0' && currentKey <= '9') {
          if (strlen(inputBuffer) < MAX_INPUT_LENGTH) {
            inputBuffer[strlen(inputBuffer)] = currentKey;
          }
        } else if (currentKey == 'B') { // Xóa ký tự cuối
          if (strlen(inputBuffer) > 0) {
            lcd.clear();
            inputBuffer[strlen(inputBuffer) - 1] = '\0';
          }
        } else if (currentKey == 'C') { // Xóa toàn bộ
          memset(inputBuffer, 0, sizeof(inputBuffer));
          lcd.clear();
        } else if (currentKey == '#') { // Kết thúc nhập
          isInputting = false;
          lcd.clear();
          lcd.setCursor(0, 0);
          lcd.print("Checking...");
          delay(500);
          checkPassword(inputBuffer); // Kiểm tra mật khẩu
          memset(inputBuffer, 0, sizeof(inputBuffer)); // Xóa bộ đệm
          return;
        }
      }

      delay(150); // Tránh debounce
    }
  }
  

  lcd.setCursor(0, 0);lcd.print("NHIET DO : ");
  lcd.setCursor(12, 0);lcd.print(temperature);
  // lcd.setCursor(0, 1);lcd.print("DO AM : ");
  // lcd.setCursor(8, 1);lcd.print(humidity);
}
void checkPassword(const char* input) {
  lcd.clear();
  lcd.setCursor(0, 0);
  String pass = Database.get<String>(client, "/PJ2/password");
  if (strcmp(input, pass.c_str()) == 0) {
    mo_cua();
  } else {
    lcd.print("SAI MAT KHAU!");
  }

  delay(2000); // Hiển thị thông báo trong 2 giây
  lcd.clear();
}
void check_light(){
    int lightValue = analogRead(LIGHT_PIN_A);
    if(last_lightValue != lightValue ){
      Database.set<int>(client, "/PJ2/light", lightValue);
      last_lightValue = lightValue;
    }
    Serial.print("Analog Value: ");
    Serial.println(lightValue);
    if (auto_control){
      Serial.println("CHE DO TU DONG");
      if (lightValue > 3600){
        digitalWrite(RELAY_IN1,HIGH);
      } else { 
        digitalWrite(RELAY_IN1,LOW);
      }
    } else {
      Serial.println("CHE DO DIEU KHIEN");
      bool den = Database.get<bool>(client, "/PJ2/den");
      if(den){
        digitalWrite(RELAY_IN1,HIGH);
      } else {
        digitalWrite(RELAY_IN1,LOW);
      }
    }

}
void check_DHT11(){
    humidity = dht.readHumidity();    // Đọc độ ẩm
    temperature = dht.readTemperature(); // Đọc nhiệt độ (°C)

    if (isnan(humidity) || isnan(temperature)) {
        Serial.println("Failed to read from DHT sensor!");
        return;
    }
    if(last_humidity != humidity ){
      Database.set<float>(client, "/PJ2/hum", humidity);
      last_humidity = humidity;
    }

    if(last_temperature != temperature ){
      last_temperature = temperature;
      if (auto_control){
        Database.set<float>(client, "/PJ2/temp", temperature);
        if(temperature > 30) {  
          digitalWrite(RELAY_IN2,HIGH);
        } else {
          digitalWrite(RELAY_IN2,LOW);
        }
      }
    }
    if (!auto_control){
      bool quat = Database.get<bool>(client, "/PJ2/quat");
      Serial.print(quat);Serial.println("  quat");
      if (quat){
        Serial.println("bat  quat");
        digitalWrite(RELAY_IN2,HIGH);
      } else {
        Serial.println("tat  quat");
        digitalWrite(RELAY_IN2,LOW);
      }
    }
    Serial.print("Humidity: ");
    Serial.print(humidity);
    Serial.print(" %\t");
    Serial.print("Temperature: ");
    Serial.print(temperature);
    Serial.println(" °C");
}
void an_ninh(){
  security = Database.get<bool>(client, "/PJ2/an_ninh");
  if(digitalRead(BUTTON_PIN) == LOW){
    Serial.println("BUTTON PRESS");
    security = !security;
    Database.set<boolean>(client, "/PJ2/an_ninh", security);
    delay(200);
  }
  if(security){

    digitalWrite(LAZER,HIGH);
    digitalWrite(LED_AN_NINH,HIGH);
    int state = digitalRead(LIGHT_A_WARNING);
    Serial.println(state);
    if(state == 1){
      Serial.print("CANH BAO");
      tone(buzzer,1535); // giúp buzzer báo với 1 tần số đã cho 
      Database.set<boolean>(client, "/PJ2/canh_bao_co_nguoi", true);
      // digitalWrite(buzzer,HIGH);
    } else {
      // digitalWrite(buzzer,LOW);
      Database.set<boolean>(client, "/PJ2/canh_bao_co_nguoi", false);
      Serial.print("TAT CANH BAO");
      noTone(buzzer); //ắt tín hiệu âm thanh
    }
  } else{
    Database.set<boolean>(client, "/PJ2/canh_bao_co_nguoi", false);
    noTone(buzzer);
    digitalWrite(LAZER,LOW);
    digitalWrite(LED_AN_NINH,LOW);
  }
}
void check_face(){
  detec_face();

}
void detec_face(){
      // Gửi dữ liệu lên Firebase
      Database.set<boolean>(client, "/PJ2/check_face", true);
      lcd.clear();
      lcd.setCursor(0, 0);
      lcd.print("DANG NHAN DIEN");
      lcd.setCursor(0, 1);
      lcd.print("...");
      delay(200);
      lcd.setCursor(0, 1);
      lcd.print("   ");
      delay(200);
      lcd.setCursor(0, 1);
      lcd.print("...");
      delay(200);
      lcd.setCursor(0, 1);
      lcd.print("   ");
      delay(200);
      lcd.setCursor(0, 1);
      lcd.print("...");
      delay(200);
      lcd.setCursor(0, 1);
      lcd.print("   ");
      delay(1000);
      true_face = Database.get<bool>(client, "/PJ2/true_face");
      if (true_face) {
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("DANG MO CUA");
        delay(300);

        String true_face = Database.get<String>(client, "/PJ2/name_face");
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("HELLO " + true_face);
        Database.set<boolean>(client, "/PJ2/door", true);
        lcd.setCursor(0, 1);
        lcd.print("DONG CUA IN ");
        myServo.write(90);  // Quay servo để mở cửa (90 độ)
        for (int countdown = 5; countdown > 0; countdown--) {
          lcd.setCursor(15, 1); // Vị trí bắt đầu hiển thị số đếm ngược
          lcd.print(" ");       // Xóa ký tự cũ
          lcd.setCursor(15, 1); // Đặt lại con trỏ để in số
          lcd.print(countdown); // Hiển thị số đếm ngược
          delay(1000);          // Dừng 1 giây
        }
        myServo.write(0);   // Đóng cửa lại (0 độ)
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("DA DONG CUA");
        Database.set<boolean>(client, "/PJ2/door", false);
        Database.set<boolean>(client, "/PJ2/true_face", false);
      } else {
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("SAI KHUON MAT !");
        Database.set<boolean>(client, "/PJ2/true_face", false);
      }
}
void mo_cua(){
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("DANG MO CUA");
    Database.set<boolean>(client, "/PJ2/door", true);
    lcd.setCursor(0, 1);
    lcd.print("DONG CUA IN ");
    myServo.write(90);  // Quay servo để mở cửa (90 độ)
    for (int countdown = 5; countdown > 0; countdown--) {
      lcd.setCursor(15, 1); // Vị trí bắt đầu hiển thị số đếm ngược
      lcd.print(" ");       // Xóa ký tự cũ
      lcd.setCursor(15, 1); // Đặt lại con trỏ để in số
      lcd.print(countdown); // Hiển thị số đếm ngược
      delay(1000);          // Dừng 1 giây
    }
    myServo.write(0);   // Đóng cửa lại (0 độ)
    Database.set<boolean>(client, "/PJ2/door", false);
}
void mo_cong(){
    Database.set<boolean>(client, "/PJ2/gate", true);
    Serial.println("The dung! Mo cua.");
    Wire.begin();
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("DANG MO CONG!");
    lcd.setCursor(0, 1);
    lcd.print("DONG CONG IN ");
    myServo_cong.write(90);  // Quay servo để mở cửa (90 độ)
    for (int countdown = 5; countdown > 0; countdown--) {
      lcd.setCursor(15, 1); // Vị trí bắt đầu hiển thị số đếm ngược
      lcd.print(" ");       // Xóa ký tự cũ
      lcd.setCursor(15, 1); // Đặt lại con trỏ để in số
      lcd.print(countdown); // Hiển thị số đếm ngược
      delay(1000);          // Dừng 1 giây
    }
    myServo_cong.write(0);   // Đóng cửa lại (0 độ)
    Database.set<boolean>(client, "/PJ2/gate", false);
    Serial.println("Cua da dong.");
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("DA DONG CUA!");
    delay(1000);
}