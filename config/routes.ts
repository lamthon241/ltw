export default [
    {
        path: '/user',
        layout: false,
        routes: [
            {
                path: '/user/login',
                layout: false,
                name: 'login',
                component: './user/Login',
            },
            {
                path: '/user',
                redirect: '/user/login',
            },
        ],
    },

    {
        path: '/dashboard',
        name: 'Dashboard',
        component: './TrangChu',
        icon: 'HomeOutlined',
    },
    {
        path: '/gioi-thieu',
        name: 'About',
        component: './TienIch/GioiThieu',
        hideInMenu: true,
    },
    {
        path: '/random-user',
        name: 'RandomUser',
        component: './RandomUser',
        icon: 'ArrowsAltOutlined',
    },
    {
        path: '/todo-list',
        name: 'TodoList',
        icon: 'OrderedListOutlined',
        component: './TodoList',
    },

    {
        name: 'Quản lý sản phẩm',  
        path: '/product-list',  
        component: './ProductList',
        icon: 'TableOutlined',    
    },

    {
        name: 'Quản lý Bán hàng',
        path: '/order-management',
        component: './OrderManagement',
        icon: 'ShopOutlined',
    },
    
    // --- CÁC BÀI THỰC HÀNH ---
    {
        name: 'TH01 - Bài 1',
        path: '/th01-bai1',
        component: './TH01/NumberGuessing', 
    },
    {
        name: 'TH01 - Bài 2',
        path: '/th01-bai2',
        component: './TH01/StudyTracker', 
    },
    {
        name: 'TH02 - Bài 1',
        path: '/th02-bai1',
        component: './TH02/Bai1', 
    },
    {
        name: 'TH02 - Bài 2',
        path: '/th02-bai2',
        component: './TH02/Bai2', 
    },
    {
        name: 'TH03',
        path: '/th03-booking',
        component: './TH03/AppointmentBooking',
    },
    {
        name: 'TH04',
        path: '/th04-diploma',
        component: './TH04/DiplomaManagement',
    },
    {
        name: 'TH05',
        path: '/th05-club',
        component: './ClubManagement',
    },
    {
        name: 'TH06',
        path: '/th-travel-planner',
        component: './TravelPlanner',
    },
    { 
        name: 'KTGK',
        path: '/ktgk', 
        component: './KTGK',
        icon: 'ShoppingCartOutlined',
    },
    {
        name: 'TH07 - Blog Cá Nhân',
        path: '/th07-blog',
        component: './TH07/index',
    },
    {
    name: 'TH08 - App Thể Dục',
        path: '/th08-fitness',
        component: './TH08/index'
    },
    {
        name: 'TH09 ',
        path: '/th09',
        component: './TH09/index', 
    },
    // --- HỆ THỐNG EXCEPTION ---
    {
        path: '/notification',
        routes: [],
        layout: false,
        hideInMenu: true,
    },
    {
        path: '/',
        redirect: '/dashboard', 
    },
    {
        path: '/403',
        component: './exception/403/403Page',
        layout: false,
    },
    {
        path: '/hold-on',
        component: './exception/DangCapNhat',
        layout: false,
    },
    {
        component: './exception/404',
    },
];