PUT THE FACE MODEL FILE IN THIS FOLDER
======================================

Required file name:   mobilefacenet.tflite
Size:                 about 5 MB

Download it from:
https://github.com/MCarlomagno/FaceRecognitionAuth/raw/refs/heads/master/assets/mobilefacenet.tflite

Save it here as:
    assets/models/mobilefacenet.tflite

Then run:
    flutter clean
    flutter pub get
    flutter build apk --release

Without this file the app still runs, but the attendance screens will show
"Face model not found" instead of opening the camera.

(This folder is listed in pubspec.yaml under flutter: assets:. Do not delete
this README until the .tflite file is in place, or the build will fail with
"asset directory does not exist".)
