import 'package:file_picker/file_picker.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:image_picker_android/image_picker_android.dart';
import 'package:image_picker_platform_interface/image_picker_platform_interface.dart';

// A file on the phone that is waiting to be uploaded
typedef PickedFile = ({String name, String path, int size});

// Opens the phone's file picker; empty if nothing was chosen
final pickFilesProvider = Provider<Future<List<PickedFile>> Function()>((ref) {
  return () async {
    final files = await FilePicker.pickFiles();
    return [
      for (final file in files)
        if (file.path case final path?)
          (name: file.name, path: path, size: await file.length() ?? 0),
    ];
  };
});

// Opens the phone's gallery for photos and videos
final pickMediaProvider = Provider<Future<List<PickedFile>> Function()>((ref) {
  return () async {
    final platform = ImagePickerPlatform.instance;
    // The gallery screen, not the file browser, on older Android too
    if (platform is ImagePickerAndroid) platform.useAndroidPhotoPicker = true;

    final files = await ImagePicker().pickMultipleMedia();
    return [
      for (final file in files)
        (name: file.name, path: file.path, size: await file.length()),
    ];
  };
});

// Opens the camera for one photo
final takePhotoProvider = Provider<Future<List<PickedFile>> Function()>((ref) {
  return () async {
    final photo = await ImagePicker().pickImage(source: ImageSource.camera);
    if (photo == null) return [];
    return [
      (
        name: photoName(photo.name, DateTime.now()),
        path: photo.path,
        size: await photo.length(),
      ),
    ];
  };
});

// The camera's own names are random letters, so a photo is named by its time
String photoName(String original, DateTime time) {
  String two(int number) => '$number'.padLeft(2, '0');
  final dot = original.lastIndexOf('.');
  final extension = dot == -1 ? '.jpg' : original.substring(dot);
  return 'Photo ${time.year}-${two(time.month)}-${two(time.day)} '
      '${two(time.hour)}-${two(time.minute)}-${two(time.second)}$extension';
}
