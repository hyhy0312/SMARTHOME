import cv2
import numpy as np
import os
import torch
import pickle
import time
from facenet_pytorch import MTCNN, InceptionResnetV1
import firebase_admin
from firebase_admin import credentials, db

import time

cred = credentials.Certificate(r"D:\HK1_2024-2025\DOAN_2_FINAL\smarthome-da2-firebase-adminsdk-2jivc-839f4f098b.json")
firebase_admin.initialize_app(cred, {
    "databaseURL": "https://smarthome-da2-default-rtdb.firebaseio.com/"
})
# url = "http://172.20.10.5:81/stream"
url = 0
ref = db.reference("PJ2")
data = ref.get()
#url = "http://" + data.get("ip") + ":81/stream"

mtcnn = MTCNN(keep_all=False, device='cpu')

model = InceptionResnetV1(pretrained='vggface2').eval()


data_file = "face_data.pkl"


def save_data(data, file_path):
    with open(file_path, "wb") as f:
        pickle.dump(data, f)


def load_data(file_path):
    if os.path.exists(file_path):
        with open(file_path, "rb") as f:
            return pickle.load(f)
    return {}


def cosine_similarity(embedding1, embedding2):
    embedding1 = embedding1.squeeze()
    embedding2 = embedding2.squeeze()
    return np.dot(embedding1, embedding2) / (np.linalg.norm(embedding1) * np.linalg.norm(embedding2))


def extract_features(img):
    faces, _ = mtcnn.detect(img)
    if faces is not None:
        for face in faces:
            x1, y1, x2, y2 = map(int, face)
            face_crop = img[y1:y2, x1:x2]
            if face_crop.size == 0:
                continue
            face_crop = cv2.resize(face_crop, (160, 160))
            face_crop = np.transpose(face_crop, (2, 0, 1)) / 255.0
            face_crop = np.expand_dims(face_crop, axis=0)
            embedding = model(torch.tensor(face_crop, dtype=torch.float32))
            return embedding.detach().numpy()
    return None


def recognize_face_for_duration(duration):
    data = load_data(data_file)
    if not data:
        print("Chưa có dữ liệu khuôn mặt.")
        return False

    cap = cv2.VideoCapture(url)
    start_time = time.time()
    while time.time() - start_time < duration:
        ret, frame = cap.read()
        if not ret:
            continue

        features = extract_features(frame)
        if features is not None:
            for name, saved_features in data.items():
                similarity = cosine_similarity(features, saved_features)
                if similarity > 0.9:
                    cap.release()
                    cv2.destroyAllWindows()
                    print(f"Nhận diện thành công: {name}")
                    

                    ref = db.reference("PJ2")
                    ref.update({"name_face": name})
                    
                    return True

    cap.release()
    cv2.destroyAllWindows()
    print("Không nhận diện được khuôn mặt.")
    return False



def register_face_with_timeout(timeout, new_face_name):
    cap = cv2.VideoCapture(url)
    start_time = time.time()
    while time.time() - start_time < timeout:
        ret, frame = cap.read()
        if not ret:
            continue
        cv2.imshow("Đăng ký khuôn mặt", frame)
        features = extract_features(frame)
        if features is not None:
            data = load_data(data_file)
            data[new_face_name] = features
            save_data(data, data_file)
            cap.release()
            cv2.destroyAllWindows()
            print(f"Đã đăng ký khuôn mặt: {new_face_name}")
            return True
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()
    print("Thời gian đăng ký khuôn mặt đã hết.")
    return False


def process_firebase():
    ref = db.reference("PJ2")
    while True:
        data = ref.get()
        if data:
            if data.get("check_face"):
                print("Bắt đầu nhận diện khuôn mặt...")
                success = recognize_face_for_duration(5)
                ref.update({"true_face": success, "check_face": False})

            if data.get("dk_face"):
                new_face_name = data.get("new_face", "Unknown")
                print(f"Bắt đầu đăng ký khuôn mặt cho {new_face_name}...")
                success = register_face_with_timeout(10, new_face_name)
                ref.update({"ok_reg_face": True})
                if success:
                    ref.update({"dk_face_done": True})
                    list_registered_faces()
                else:
                    ref.update({"dk_face_done": False})
                ref.update({"dk_face": False})
                time.sleep(2)
                ref.update({"ok_reg_face": False})
            if data.get("delete_face"):
                name_to_delete = data.get("name_delete")
                if name_to_delete:
                    print(f"Bắt đầu xóa khuôn mặt {name_to_delete}...")

                    success = delete_registered_face(name_to_delete)
                    if success:
                        ref.update({"check_delete": f"Khuôn mặt {name_to_delete} đã được xóa thành công."})
                        list_registered_faces()
                    else:
                        ref.update({"check_delete": f"Khuôn mặt {name_to_delete} không tồn tại trong cơ sở dữ liệu."})
                    ref.update({"delete_face": False})



def list_registered_faces():

    data = load_data(data_file)
    

    if data:
        print("Các khuôn mặt đã đăng ký:")
        names_list = [] 
        for name in data.keys():
            print(name)
            names_list.append(name) 

        ref = db.reference("/PJ2/name_reg")
        ref.set(names_list)  
    else:
        print("Chưa có khuôn mặt nào được đăng ký.")


def delete_registered_face(name_to_delete):
    data = load_data(data_file)
    if name_to_delete in data:
        del data[name_to_delete]
        save_data(data, data_file)
        print(f"Khuôn mặt của {name_to_delete} đã được xóa.")
        return True
    else:
        print(f"Khuôn mặt của {name_to_delete} không tồn tại trong cơ sở dữ liệu.")
        return False


def main():
    
    # ref = db.reference("PJ2")
    # data = ref.get()
    # url = "http://" + data.get("ip") + ":81/stream"
    # print(url)


    list_registered_faces()
    process_firebase()

if __name__ == "__main__":
    main()
