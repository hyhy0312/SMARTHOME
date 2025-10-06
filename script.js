// Fake user data
const users = {
    admin: { password: "admin", role: "Admin" },
    user1: { password: "user", role: "User" },
    user2: { password: "user", role: "User" }
};

// Handle login
document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
        loginForm.addEventListener("submit", function (e) {
            e.preventDefault();

            const username = document.getElementById("username").value;
            const password = document.getElementById("password").value;
            const errorMessage = document.getElementById("errorMessage");

            if (users[username] && users[username].password === password) {
                localStorage.setItem("role", users[username].role);
                window.location.href = "index.html"; // Redirect to dashboard
            } else {
                errorMessage.textContent = "Invalid username or password!";
            }
        });
    }

    // Handle role display on dashboard
    const roleSpan = document.getElementById("role");
    if (roleSpan) {
        const role = localStorage.getItem("role");
        if (role) {
            roleSpan.textContent = role;
            // Hide or show elements based on user role
            updateUIBasedOnRole(role);
        } else {
            window.location.href = "login.html"; // If no role is found, redirect to login
        }
    }
});

// Function to update the UI based on user role (admin/user)
function updateUIBasedOnRole(role) {
    if (role === "Admin") {
        // Show all controls for admin
        document.querySelectorAll('.control-section').forEach(section => {
            section.classList.remove('hidden');
        });
        document.querySelectorAll('.user-only').forEach(element => {
            element.classList.remove('hidden');
        });
        document.querySelectorAll('.admin-only').forEach(element => {
            element.classList.remove('hidden');
        });
    } else if (role === "User") {
        // Only show temperature and humidity for user
        document.querySelectorAll('.control-section').forEach(section => {
            section.classList.add('hidden');
        });
        document.querySelectorAll('.user-only').forEach(element => {
            element.classList.remove('hidden');
        });
        document.querySelectorAll('.admin-only').forEach(element => {
            element.classList.add('hidden');
        });
    }
}

// Handle logout
function logout() {
    localStorage.clear();
    window.location.href = "login.html"; // Redirect to login page
}

const sensorData = {
    light: 100,        // Đơn vị: lux
    temperature: 25,   // Đơn vị: °C
    humidity: 60       // Đơn vị: %
};

const systemStatus = {
    gate: "Đóng",      // Trạng thái cổng
    door: "Đóng",      // Trạng thái cửa
    alert: false       // Trạng thái cảnh báo
};

// Hiển thị thông tin cảm biến và trạng thái
function updateDashboard() {
    document.getElementById("lightSensor").textContent = `${sensorData.light} lux`;
    document.getElementById("temperatureSensor").textContent = `${sensorData.temperature}°C`;
    document.getElementById("humiditySensor").textContent = `${sensorData.humidity}%`;
    document.getElementById("gateStatus").textContent = systemStatus.gate;
    document.getElementById("doorStatus").textContent = systemStatus.door;
    document.getElementById("alertStatus").textContent = systemStatus.alert ? "Bật" : "Tắt";
}

// Bật/tắt cảnh báo
function toggleAlert() {
    const alertButton = document.getElementById("toggleAlert");

    // Thay đổi trạng thái cảnh báo
    systemStatus.alert = !systemStatus.alert;

    // Cập nhật giao diện
    if (systemStatus.alert) {
        alertButton.textContent = "Tắt cảnh báo";
        alertButton.classList.remove("off");
        alertButton.classList.add("on");
    } else {
        alertButton.textContent = "Bật cảnh báo";
        alertButton.classList.remove("on");
        alertButton.classList.add("off");
    }

    updateDashboard();
}
const firebaseConfig = {
    apiKey: "AIzaSyDCYxCi0YgaRls0URtdAnUgJo9FB9-k6eg",
    authDomain: "smarthome-da2.firebaseapp.com",
    databaseURL: "https://smarthome-da2-default-rtdb.firebaseio.com",
    projectId: "smarthome-da2",
    storageBucket: "smarthome-da2.firebasestorage.app",
    messagingSenderId: "787164218980",
    appId: "1:787164218980:web:056b78c9c3030e68df8171",
    measurementId: "G-Q43SBRW042"
  };

firebase.initializeApp(firebaseConfig);
// Initialize Realtime Database and get a reference to the service
var database = firebase.database();


////////////function//////////////////
window.onload = function() {

    database.ref("/PJ2/door").on("value", function(snapshot) { 
        var state_sensor1 = snapshot.val();
        updateSwitchState("lightSwitch", state_sensor1);
    });
    database.ref("/PJ2/gate").on("value", function(snapshot) { 
        var state_sensor2 = snapshot.val();
        updateSwitchState("fanSwitch", state_sensor2);
    });
    database.ref("/PJ2/an_ninh").on("value", function(snapshot) { 
        var state_sensor3 = snapshot.val();
        updateSwitchState("securitySwitch", state_sensor3);
    });  
    database.ref("/PJ2/den").on("value", function(snapshot) { 
        var state_sensor4 = snapshot.val();
        updateSwitchState("denSwitch", state_sensor4);
    });  
    database.ref("/PJ2/quat").on("value", function(snapshot) { 
        var state_sensor5 = snapshot.val();
        updateSwitchState("quatSwitch", state_sensor5);
    });  
    database.ref("/PJ2/auto").on("value", function(snapshot) { 
        var state_sensor6 = snapshot.val();
        updateSwitchState("autoSwitch", state_sensor6);
    });  
    // Hàm cập nhật giao diện switch dựa vào trạng thái Firebase
    function updateSwitchState(switchId, state) {
        var sensorSwitch = document.getElementById(switchId);
    
        if (sensorSwitch) {
            sensorSwitch.checked = !!state; // Chuyển đổi trạng thái switch
        }
    }
    

    // Hàm toggle để thay đổi trạng thái khi người dùng bấm nút
    // Thêm sự kiện 'change' cho switch
    document.getElementById("lightSwitch").addEventListener("change", function () {
        toggleSensor("lightSwitch");
    });

    document.getElementById("fanSwitch").addEventListener("change", function () {
        toggleSensor("fanSwitch");
    });

    // Hàm xử lý khi toggle switch
    function toggleSensor(sensorId) {
        var sensorSwitch = document.getElementById(sensorId);
        if (!sensorSwitch) return;

        // Lấy trạng thái hiện tại của switch (true: bật, false: tắt)
        var currentState = sensorSwitch.checked;

        // Xác định đường dẫn Firebase dựa vào sensorId
        var sensorStatePath = (sensorId === "lightSwitch") ? "/PJ2/door" : "/PJ2/gate";

        // Cập nhật trạng thái mới lên Firebase
        database.ref(sensorStatePath).set(currentState)
            .then(() => {
                console.log(`Cập nhật ${sensorId} lên Firebase thành công: ${currentState}`);
            })
            .catch((error) => {
                console.error(`Lỗi khi cập nhật ${sensorId}:`, error);
            });
    }
    // Gán sự kiện 'change' cho switch securitySwitch
    document.getElementById("securitySwitch").addEventListener("change", function () {
        toggleSecurityMode();
    });

    // Hàm xử lý khi người dùng bật/tắt chế độ chống trộm
    function toggleSecurityMode() {
        var securitySwitch = document.getElementById("securitySwitch");
        if (!securitySwitch) return;

        // Lấy trạng thái hiện tại của switch (true: bật, false: tắt)
        var currentState = securitySwitch.checked;

        // Cập nhật trạng thái mới lên Firebase tại đường dẫn /PJ2/an_ninh
        database.ref("/PJ2/an_ninh").set(currentState)
            .then(() => {
                console.log(`Cập nhật chế độ chống trộm lên Firebase thành công: ${currentState}`);
            })
            .catch((error) => {
                console.error("Lỗi khi cập nhật chế độ chống trộm:", error);
            });
    }


    //////////////////////////////////
    document.getElementById("denSwitch").addEventListener("change", function () {
        var securitySwitch = document.getElementById("denSwitch");
        if (!securitySwitch) return;

        // Lấy trạng thái hiện tại của switch (true: bật, false: tắt)
        var currentState = securitySwitch.checked;

        // Cập nhật trạng thái mới lên Firebase tại đường dẫn /PJ2/an_ninh
        database.ref("/PJ2/den").set(currentState)
            .then(() => {
                console.log(`Cập nhật chế độ đèn lên Firebase thành công: ${currentState}`);
            })
            .catch((error) => {
                console.error("Lỗi khi cập nhật chế độ đèn:", error);
            });
    });
    document.getElementById("quatSwitch").addEventListener("change", function () {
        var securitySwitch = document.getElementById("quatSwitch");
        if (!securitySwitch) return;

        // Lấy trạng thái hiện tại của switch (true: bật, false: tắt)
        var currentState = securitySwitch.checked;

        // Cập nhật trạng thái mới lên Firebase tại đường dẫn /PJ2/an_ninh
        database.ref("/PJ2/quat").set(currentState)
            .then(() => {
                console.log(`Cập nhật chế độ quạt lên Firebase thành công: ${currentState}`);
            })
            .catch((error) => {
                console.error("Lỗi khi cập nhật chế độ quạt:", error);
            });
    });

    document.getElementById("autoSwitch").addEventListener("change", function () {
        var securitySwitch = document.getElementById("autoSwitch");
        if (!securitySwitch) return;

        // Lấy trạng thái hiện tại của switch (true: bật, false: tắt)
        var currentState = securitySwitch.checked;

        // Cập nhật trạng thái mới lên Firebase tại đường dẫn /PJ2/an_ninh
        database.ref("/PJ2/auto").set(currentState)
            .then(() => {
                console.log(`Cập nhật chế độ auto lên Firebase thành công: ${currentState}`);
            })
            .catch((error) => {
                console.error("Lỗi khi cập nhật chế độ auto:", error);
            });
    });


    database.ref("/PJ2/hum").on("value", function(snapshot) { 
        var distanceSensor1 = snapshot.val();
        updateDistanceDisplay("humidity", distanceSensor1);
    });

    // Lắng nghe thay đổi giá trị từ Firebase và cập nhật khoảng cách cho value_sensor2
    database.ref("/PJ2/temp").on("value", function(snapshot) { 
        var distanceSensor2 = snapshot.val();
        updateDistanceDisplay("temperature", distanceSensor2);
    });

    // Hàm cập nhật hiển thị khoảng cách cho từng sensor
    function updateDistanceDisplay(sensorId, distance) {
        var sensorValueElement = document.getElementById(sensorId);

        if (sensorValueElement) {
            sensorValueElement.innerText = distance ;
        }
    }
// Lắng nghe thay đổi dữ liệu từ Firebase cho Cảnh báo
database.ref("/test/warnning").on("value", function(snapshot) {
    var warnningData = snapshot.val();
    
    // Dữ liệu cho cột "Gate" và "In House"
    var gateTimes = [];
    var inHouseTimes = [];

    // Duyệt qua các giá trị trong warnningData
    for (var key in warnningData) {
        if (warnningData.hasOwnProperty(key)) {
            var timestamp = warnningData[key];
            var date = formatDate(timestamp); // Định dạng lại thời gian
            
            // Phân loại theo "Gate" và "In House"
            if (timestamp.includes("Gate")) {
                gateTimes.push(date); // Thêm vào cột "Gate"
            } else if (timestamp.includes("In House")) {
                inHouseTimes.push(date); // Thêm vào cột "In House"
            }
        }
    }

    console.log("Gate Times: ", gateTimes);
    console.log("In House Times: ", inHouseTimes);
    
    // Cập nhật bảng cho cả hai cột "Gate" và "In House"
    updateWarnningTable(gateTimes, inHouseTimes);
});

// Hàm định dạng ngày giờ từ chuỗi 'yyyyMMdd_HHmmss'
function formatDate(timestamp) {
    var year = timestamp.substring(0, 4);
    var month = timestamp.substring(4, 6);
    var day = timestamp.substring(6, 8);
    var hour = timestamp.substring(9, 11);
    var minute = timestamp.substring(11, 13);
    var second = timestamp.substring(13, 15);
    
    return day + "/" + month + "/" + year + " " + hour + ":" + minute + ":" + second;
}

// Hàm cập nhật bảng cho hai cột "Gate" và "In House"
function updateWarnningTable(gateTimes, inHouseTimes) {
    var table = document.getElementById("timeTable").getElementsByTagName('tbody')[0];

    // Xóa các dòng cũ trong bảng
    table.innerHTML = "";

    // Tạo danh sách tối đa giữa 2 cột
    var maxLength = Math.max(gateTimes.length, inHouseTimes.length);

    // Tạo các dòng mới trong bảng
    for (var i = 0; i < maxLength; i++) {
        var row = table.insertRow();

        // Thêm dữ liệu vào các cột
        var cell1 = row.insertCell(0); // Cột "Gate"
        var cell2 = row.insertCell(1); // Cột "In House"

        // Cập nhật dữ liệu cho cột "Gate"
        if (i < gateTimes.length) {
            cell1.innerHTML = gateTimes[i];
        } else {
            cell1.innerHTML = ""; // Nếu không có dữ liệu thì để trống
        }

        // Cập nhật dữ liệu cho cột "In House"
        if (i < inHouseTimes.length) {
            cell2.innerHTML = inHouseTimes[i];
        } else {
            cell2.innerHTML = ""; // Nếu không có dữ liệu thì để trống
        }
    }
}
}


document.addEventListener("DOMContentLoaded", () => {
    const registerFaceButton = document.getElementById("registerFaceButton");
    const faceNameInput = document.getElementById("faceNameInput");
    const loadingMessage = document.getElementById("loadingMessage"); // Thông báo đang nhận diện khuôn mặt

    if (registerFaceButton && faceNameInput) {
        registerFaceButton.addEventListener("click", () => {
            const name = faceNameInput.value.trim();

            if (!name) {
                alert("Please enter a name before registering.");
                return;
            }

            // Lấy danh sách các tên đã đăng ký từ Firebase
            database.ref("/PJ2/name_reg").once("value")
                .then((snapshot) => {
                    const registeredNames = snapshot.val() || [];

                    // Kiểm tra nếu tên đã tồn tại trong danh sách
                    if (registeredNames.includes(name)) {
                        alert(`The name "${name}" is already registered. Please choose another name.`);
                        return;
                    }

                    // Cập nhật giá trị Firebase tại đường dẫn /PJ2/new_face với tên
                    database.ref("/PJ2/new_face").set(name)
                        .then(() => {
                            console.log(`Cập nhật /PJ2/new_face thành công với tên: ${name}`);

                            // Set giá trị /PJ2/dk_face = true sau khi cập nhật /PJ2/new_face
                            database.ref("/PJ2/dk_face").set(true)
                                .then(() => {
                                    console.log("Cập nhật /PJ2/dk_face thành true.");

                                    // Hiển thị thông báo "Vui lòng đợi, đang nhận diện khuôn mặt mới"
                                    loadingMessage.style.display = "block";

                                    // Kiểm tra liên tục giá trị của /PJ2/ok_reg_face
                                    const okRegFaceRef = database.ref("/PJ2/ok_reg_face");

                                    const checkOkRegFace = setInterval(() => {
                                        okRegFaceRef.once("value")
                                            .then((snapshot) => {
                                                const okRegFace = snapshot.val();
                                                if (okRegFace === true) {
                                                    clearInterval(checkOkRegFace); // Dừng vòng lặp khi ok_reg_face = true

                                                    // Kiểm tra giá trị của /PJ2/dk_face_done
                                                    const dkFaceDoneRef = database.ref("/PJ2/dk_face_done");
                                                    dkFaceDoneRef.once("value")
                                                        .then((snapshot) => {
                                                            const dkFaceDone = snapshot.val();

                                                            loadingMessage.style.display = "none"; // Ẩn thông báo đang nhận diện khuôn mặt

                                                            if (dkFaceDone === true) {
                                                                alert(`Đăng ký khuôn mặt thành công cho ${name}!`);
                                                                console.log("Cập nhật /PJ2/dk_face thành công.");

                                                                // Set giá trị /PJ2/dk_face_done = false sau khi đăng ký thành công
                                                                database.ref("/PJ2/dk_face_done").set(false)
                                                                    .then(() => {
                                                                        console.log("Cập nhật /PJ2/dk_face_done thành false.");
                                                                    })
                                                                    .catch((error) => {
                                                                        alert("Failed to update /PJ2/dk_face_done. Please try again.");
                                                                        console.error("Lỗi khi cập nhật /PJ2/dk_face_done:", error);
                                                                    });
                                                            } else {
                                                                alert("Đăng ký khuôn mặt thất bại, không nhận diện được khuôn mặt vui lòng thử lại");
                                                                console.log("Không nhận diện được khuôn mặt.");
                                                            }
                                                        })
                                                        .catch((error) => {
                                                            alert("Failed to check face registration status. Please try again.");
                                                            console.error("Lỗi khi lấy giá trị /PJ2/dk_face_done:", error);
                                                        });
                                                }
                                            })
                                            .catch((error) => {
                                                alert("Failed to check face recognition status. Please try again.");
                                                console.error("Lỗi khi lấy giá trị /PJ2/ok_reg_face:", error);
                                            });
                                    }, 1000); // Kiểm tra mỗi 1 giây
                                })
                                .catch((error) => {
                                    alert("Failed to set /PJ2/dk_face. Please try again.");
                                    console.error("Lỗi khi cập nhật /PJ2/dk_face:", error);
                                });
                        })
                        .catch((error) => {
                            alert("Failed to register the face. Please try again.");
                            console.error("Lỗi khi cập nhật /PJ2/new_face:", error);
                        });
                })
                .catch((error) => {
                    alert("Failed to check registered names. Please try again.");
                    console.error("Lỗi khi lấy danh sách tên đã đăng ký:", error);
                });
        });
    }
});




document.addEventListener("DOMContentLoaded", () => {
    const deleteFaceButton = document.getElementById("deleteFaceButton");
    const deleteFaceNameInput = document.getElementById("deleteFaceName");

    if (deleteFaceButton && deleteFaceNameInput) {
        deleteFaceButton.addEventListener("click", () => {
            const name = deleteFaceNameInput.value.trim();

            if (!name) {
                alert("Please enter a name to delete.");
                return;
            }

            // Lưu tên vào /PJ2/name_delete
            database.ref("/PJ2/name_delete").set(name)
                .then(() => {
                    console.log(`Updated /PJ2/name_delete with value: ${name}`);

                    // Đợi 500ms và set /PJ2/delete_face thành true
                    setTimeout(() => {
                        database.ref("/PJ2/delete_face").set(true)
                            .then(() => {
                                console.log("Set /PJ2/delete_face to true");

                                // Đợi thêm 1s và đọc giá trị từ /PJ2/check_delete
                                setTimeout(() => {
                                    database.ref("/PJ2/check_delete").once("value")
                                        .then((snapshot) => {
                                            const message = snapshot.val();
                                            if (message) {
                                                alert(message);
                                                console.log(`Received message from /PJ2/check_delete: ${message}`);
                                            } else {
                                                alert("No response from /PJ2/check_delete.");
                                            }
                                        })
                                        .catch((error) => {
                                            console.error("Error reading /PJ2/check_delete:", error);
                                            alert("Failed to retrieve the delete status. Please try again.");
                                        });
                                }, 1000);
                            })
                            .catch((error) => {
                                console.error("Error setting /PJ2/delete_face:", error);
                                alert("Failed to initiate face deletion. Please try again.");
                            });
                    }, 500);
                })
                .catch((error) => {
                    console.error("Error updating /PJ2/name_delete:", error);
                    alert("Failed to set the name for deletion. Please try again.");
                });
        });
    }
});


document.addEventListener("DOMContentLoaded", () => {
    const facesTableBody = document.querySelector("#faces-table tbody");

    // Hàm tải dữ liệu từ /PJ2/name_reg và hiển thị lên bảng
    const loadRegisteredFaces = () => {
        database.ref("/PJ2/name_reg").once("value")
            .then((snapshot) => {
                const names = snapshot.val();

                // Xóa các hàng hiện tại trong bảng
                facesTableBody.innerHTML = "";

                if (names) {
                    // Duyệt qua các tên và thêm vào bảng
                    Object.values(names).forEach((name, index) => {
                        const row = document.createElement("tr");

                        // Tạo ô cho số thứ tự
                        const sttCell = document.createElement("td");
                        sttCell.textContent = index + 1; // Số thứ tự bắt đầu từ 1
                        row.appendChild(sttCell);

                        // Tạo ô cho tên
                        const nameCell = document.createElement("td");
                        nameCell.textContent = name;
                        row.appendChild(nameCell);

                        // Thêm hàng vào bảng
                        facesTableBody.appendChild(row);
                    });
                    console.log("Registered faces loaded successfully.");
                } else {
                    // Nếu không có tên nào, hiển thị thông báo
                    const row = document.createElement("tr");
                    const sttCell = document.createElement("td");
                    sttCell.textContent = "-";
                    const nameCell = document.createElement("td");
                    nameCell.textContent = "No registered faces found.";
                    row.appendChild(sttCell);
                    row.appendChild(nameCell);
                    facesTableBody.appendChild(row);
                }
            })
    };

    // Gọi hàm để tải dữ liệu khi trang được tải
    loadRegisteredFaces();
});
document.addEventListener("DOMContentLoaded", () => {
    // Hàm kiểm tra mật khẩu cũ và cập nhật mật khẩu mới
    const handlePasswordChange = () => {
        const oldPasswordInput = document.getElementById("oldPassword");
        const newPasswordInput = document.getElementById("newPassword");

        const oldPassword = oldPasswordInput.value;
        const newPassword = newPasswordInput.value;

        if (!oldPassword || !newPassword) {
            alert("Vui lòng nhập đầy đủ thông tin!");
            return;
        }

        // Kiểm tra định dạng mật khẩu mới
        const isNumeric = /^\d+$/; // Biểu thức regex kiểm tra chỉ chứa số từ 0-9
        if (!isNumeric.test(newPassword)) {
            alert("Vui lòng nhập đúng định dạng là số!");
            return;
        }

        // Đọc giá trị mật khẩu hiện tại từ Firebase
        database.ref("/PJ2/password").once("value")
            .then((snapshot) => {
                const currentPassword = snapshot.val();

                if (oldPassword === currentPassword) {
                    // Mật khẩu cũ đúng, cập nhật mật khẩu mới
                    database.ref("/PJ2/password").set(newPassword)
                        .then(() => {
                            alert("Đổi mật khẩu thành công!");
                            // Xóa dữ liệu ô nhập
                            oldPasswordInput.value = "";
                            newPasswordInput.value = "";
                        })
                        .catch((error) => {
                            console.error("Lỗi khi cập nhật mật khẩu:", error);
                            alert("Đã xảy ra lỗi, vui lòng thử lại.");
                        });
                } else {
                    // Mật khẩu cũ không khớp
                    alert("Sai mật khẩu cũ!");
                }
            })
            .catch((error) => {
                console.error("Lỗi khi lấy mật khẩu từ Firebase:", error);
                alert("Đã xảy ra lỗi, vui lòng thử lại.");
            });
    };

    // Thêm sự kiện submit cho form
    const passwordChangeForm = document.getElementById("passwordChangeForm");
    passwordChangeForm.addEventListener("submit", (event) => {
        event.preventDefault(); // Ngăn form gửi yêu cầu mặc định
        handlePasswordChange(); // Gọi hàm xử lý đổi mật khẩu
    });
});
document.addEventListener("DOMContentLoaded", () => {
    const alertSection = document.getElementById("alert-section");

    // Lắng nghe giá trị từ /PJ2/canh_bao_co_nguoi
    const listenForAlerts = () => {
        database.ref("/PJ2/canh_bao_co_nguoi").on("value", (snapshot) => {
            const alertStatus = snapshot.val();

            if (alertStatus === true) {
                alertSection.classList.remove("hidden"); // Hiển thị vùng cảnh báo
                alertSection.classList.add("blinking"); // Thêm hiệu ứng nhấp nháy
            } else {
                alertSection.classList.add("hidden"); // Ẩn vùng cảnh báo
                alertSection.classList.remove("blinking"); // Loại bỏ hiệu ứng nhấp nháy
            }
        });
    };

    // Gọi hàm để bắt đầu lắng nghe
    listenForAlerts();
});
